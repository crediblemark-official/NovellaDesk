import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type {
  OrderFilters,
  OrderRecord,
  OrderSummary,
  PaymentRecord,
  PaymentStatus,
} from '../src/types/novella'
import {
  pgAddPaymentToOrder,
  pgCreateOrder,
  pgDeleteOrder,
  pgDeletePaymentFromOrder,
  pgListOrders,
  pgUpdateOrder,
} from './pgStore'
import { SEED_ORDERS } from './seed'

const isPostgresEnabled = () => Boolean(process.env.DATABASE_URL)

const DATA_DIR = join(process.cwd(), 'data')
const DATA_FILE = join(DATA_DIR, 'novella-db.json')

function getIsoWeekKey(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  if (!y || !m || !d) return ''
  const date = new Date(Date.UTC(y, m - 1, d))
  const dayNum = date.getUTCDay() || 7
  date.setUTCDate(date.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1))
  const weekNo = Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
  return `${date.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`
}

function matchesDateFilter(
  dateStr: string | undefined,
  granularity: OrderFilters['granularity'],
  dateValue: string | undefined,
): boolean {
  if (!granularity || granularity === 'all' || !dateValue) return true
  if (!dateStr) return false

  if (granularity === 'date') return dateStr === dateValue
  if (granularity === 'week') return getIsoWeekKey(dateStr) === dateValue
  if (granularity === 'month') return dateStr.startsWith(dateValue)
  if (granularity === 'year') return dateStr.startsWith(dateValue)
  return true
}

export function recalculateOrderTotals(order: OrderRecord): OrderRecord {
  const totalTerbayar = order.payments.reduce((sum, p) => sum + Number(p.nominal || 0), 0)
  const totalTagihan = Math.max(0, Number(order.totalTagihanSementara || 0))
  const kekurangan = Math.max(0, totalTagihan - totalTerbayar)

  let statusPembayaran: PaymentStatus = 'BELUM_DP'
  const hasDp = order.payments.some((p) => p.jenis === 'DP' && p.nominal > 0)
  const hasPelunasan = order.payments.some((p) => p.jenis === 'PELUNASAN' && p.nominal > 0)

  if (totalTagihan > 0 && kekurangan === 0) {
    statusPembayaran = 'LUNAS'
  } else if (hasPelunasan && kekurangan === 0) {
    statusPembayaran = 'LUNAS'
  } else if (order.payments.length > 1 || (order.payments.some((p) => p.jenis === 'CICILAN') && totalTerbayar > 0)) {
    statusPembayaran = 'CICILAN'
  } else if (hasDp || totalTerbayar > 0) {
    statusPembayaran = 'DP'
  }

  return {
    ...order,
    totalTagihanSementara: totalTagihan,
    totalTerbayar,
    kekurangan,
    statusPembayaran,
  }
}

async function readDb(): Promise<OrderRecord[]> {
  try {
    const raw = await readFile(DATA_FILE, 'utf-8')
    const parsed = JSON.parse(raw) as OrderRecord[]
    return parsed.map(recalculateOrderTotals)
  } catch {
    await mkdir(DATA_DIR, { recursive: true })
    const seeded = SEED_ORDERS.map(recalculateOrderTotals)
    await writeFile(DATA_FILE, JSON.stringify(seeded, null, 2), 'utf-8')
    return seeded
  }
}

async function writeDb(orders: OrderRecord[]): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true })
  await writeFile(DATA_FILE, JSON.stringify(orders, null, 2), 'utf-8')
}

export function filterAndSummarizeOrders(
  orders: OrderRecord[],
  filters: OrderFilters,
): { items: OrderRecord[]; summary: OrderSummary } {
  const q = filters.search?.trim().toLowerCase() ?? ''
  const judulQ = filters.judul?.trim().toLowerCase() ?? ''
  const penulisQ = filters.penulis?.trim().toLowerCase() ?? ''
  const pembawaQ = filters.pembawaNaskah?.trim().toLowerCase() ?? ''

  const filtered = orders.filter((order) => {
    if (q) {
      const hay = `${order.judul} ${order.namaPenulis} ${order.pembawaNaskah} ${order.ukuran}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    if (judulQ && !order.judul.toLowerCase().includes(judulQ)) return false
    if (penulisQ && !order.namaPenulis.toLowerCase().includes(penulisQ)) return false
    if (pembawaQ && !order.pembawaNaskah.toLowerCase().includes(pembawaQ)) return false

    if (filters.minCetak != null && order.jumlahCetak < filters.minCetak) return false
    if (filters.maxCetak != null && order.jumlahCetak > filters.maxCetak) return false

    const hasDp = order.payments.some((p) => p.jenis === 'DP' && p.nominal > 0)
    if (filters.dpFilter === 'has_dp' && !hasDp) return false
    if (filters.dpFilter === 'no_dp' && hasDp) return false

    const isLunas = order.statusPembayaran === 'LUNAS' || order.kekurangan === 0
    if (filters.pelunasanFilter === 'lunas' && !isLunas) return false
    if (filters.pelunasanFilter === 'belum_lunas' && isLunas) return false

    if (filters.kekuranganFilter === 'ada_kekurangan' && order.kekurangan <= 0) return false
    if (filters.kekuranganFilter === 'nol' && order.kekurangan > 0) return false

    if (filters.granularity && filters.granularity !== 'all' && filters.dateValue) {
      const target = filters.dateTarget ?? 'tanggalMasuk'
      if (target === 'tanggalMasuk') {
        if (!matchesDateFilter(order.tanggalMasuk, filters.granularity, filters.dateValue)) {
          return false
        }
      } else if (target === 'dpDate') {
        const dpMatch = order.payments
          .filter((p) => p.jenis === 'DP')
          .some((p) => matchesDateFilter(p.tanggalBayar, filters.granularity, filters.dateValue))
        if (!dpMatch) return false
      } else if (target === 'pelunasanDate') {
        const pelunasanMatch = order.payments
          .filter((p) => p.jenis === 'PELUNASAN')
          .some((p) => matchesDateFilter(p.tanggalBayar, filters.granularity, filters.dateValue))
        if (!pelunasanMatch) return false
      }
    }

    return true
  })

  const sortBy = filters.sortBy ?? 'newest'
  filtered.sort((a, b) => {
    if (sortBy === 'no_urut') return a.noUrut - b.noUrut
    if (sortBy === 'kekurangan_desc') return b.kekurangan - a.kekurangan
    if (sortBy === 'tagihan_desc') return b.totalTagihanSementara - a.totalTagihanSementara
    if (sortBy === 'cetak_desc') return b.jumlahCetak - a.jumlahCetak
    return b.tanggalMasuk.localeCompare(a.tanggalMasuk) || b.noUrut - a.noUrut
  })

  const summary = filtered.reduce<OrderSummary>(
    (acc, order) => {
      acc.totalOrders += 1
      acc.totalEksemplar += order.jumlahCetak
      acc.totalTagihan += order.totalTagihanSementara
      acc.totalTerbayar += order.totalTerbayar
      acc.totalKekurangan += order.kekurangan
      for (const p of order.payments) {
        if (p.jenis === 'DP') acc.totalDp += p.nominal
        if (p.jenis === 'PELUNASAN') acc.totalPelunasan += p.nominal
      }
      return acc
    },
    {
      totalOrders: 0,
      totalEksemplar: 0,
      totalTagihan: 0,
      totalDp: 0,
      totalPelunasan: 0,
      totalTerbayar: 0,
      totalKekurangan: 0,
    },
  )

  return { items: filtered, summary }
}

export async function listOrders(filters: OrderFilters) {
  if (isPostgresEnabled()) return pgListOrders(filters)
  const all = await readDb()
  return filterAndSummarizeOrders(all, filters)
}

export async function createOrder(
  payload: Omit<
    OrderRecord,
    'id' | 'noUrut' | 'totalTerbayar' | 'kekurangan' | 'statusPembayaran' | 'createdAt' | 'updatedAt'
  >,
): Promise<OrderRecord> {
  if (isPostgresEnabled()) return pgCreateOrder(payload)
  const all = await readDb()
  const maxNo = all.reduce((max, item) => Math.max(max, item.noUrut), 0)
  const now = new Date().toISOString()
  const orderId = `ord-${crypto.randomUUID().slice(0, 8)}`

  const newOrder: OrderRecord = recalculateOrderTotals({
    ...payload,
    id: orderId,
    noUrut: maxNo + 1,
    totalTerbayar: 0,
    kekurangan: payload.totalTagihanSementara,
    statusPembayaran: 'BELUM_DP',
    createdAt: now,
    updatedAt: now,
    requests: (payload.requests ?? []).map((r, i) => ({
      ...r,
      id: r.id || `req-${crypto.randomUUID().slice(0, 8)}`,
      orderId,
      urutan: r.urutan || i + 1,
    })),
    revisions: (payload.revisions ?? []).map((rev) => ({
      ...rev,
      id: rev.id || `rev-${crypto.randomUUID().slice(0, 8)}`,
      orderId,
    })),
    merchandise: (payload.merchandise ?? []).map((m) => ({
      ...m,
      id: m.id || `mer-${crypto.randomUUID().slice(0, 8)}`,
      orderId,
    })),
    payments: (payload.payments ?? []).map((p) => {
      const paymentId = p.id || `pay-${crypto.randomUUID().slice(0, 8)}`
      return {
        ...p,
        id: paymentId,
        orderId,
        proofs: (p.proofs ?? []).map((pf) => ({
          ...pf,
          id: pf.id || `prf-${crypto.randomUUID().slice(0, 8)}`,
          paymentId,
        })),
      }
    }),
  })

  all.push(newOrder)
  await writeDb(all)
  return newOrder
}

export async function updateOrder(
  id: string,
  patch: Partial<OrderRecord>,
): Promise<OrderRecord | null> {
  if (isPostgresEnabled()) return pgUpdateOrder(id, patch)
  const all = await readDb()
  const idx = all.findIndex((o) => o.id === id)
  if (idx === -1) return null

  const existing = all[idx]
  const updated = recalculateOrderTotals({
    ...existing,
    ...patch,
    id: existing.id,
    noUrut: existing.noUrut,
    updatedAt: new Date().toISOString(),
  })

  all[idx] = updated
  await writeDb(all)
  return updated
}

export async function deleteOrder(id: string): Promise<boolean> {
  if (isPostgresEnabled()) return pgDeleteOrder(id)
  const all = await readDb()
  const next = all.filter((o) => o.id !== id)
  if (next.length === all.length) return false
  await writeDb(next)
  return true
}

export async function addPaymentToOrder(
  orderId: string,
  payment: Omit<PaymentRecord, 'id' | 'orderId'>,
): Promise<OrderRecord | null> {
  if (isPostgresEnabled()) return pgAddPaymentToOrder(orderId, payment)
  const all = await readDb()
  const idx = all.findIndex((o) => o.id === orderId)
  if (idx === -1) return null

  const paymentId = `pay-${crypto.randomUUID().slice(0, 8)}`
  const newPayment: PaymentRecord = {
    ...payment,
    id: paymentId,
    orderId,
    proofs: (payment.proofs ?? []).map((pf) => ({
      ...pf,
      id: pf.id || `prf-${crypto.randomUUID().slice(0, 8)}`,
      paymentId,
      uploadedAt: pf.uploadedAt || new Date().toISOString(),
    })),
  }

  const updated = recalculateOrderTotals({
    ...all[idx],
    payments: [...all[idx].payments, newPayment],
    updatedAt: new Date().toISOString(),
  })

  all[idx] = updated
  await writeDb(all)
  return updated
}

export async function deletePaymentFromOrder(
  orderId: string,
  paymentId: string,
): Promise<OrderRecord | null> {
  if (isPostgresEnabled()) return pgDeletePaymentFromOrder(orderId, paymentId)
  const all = await readDb()
  const idx = all.findIndex((o) => o.id === orderId)
  if (idx === -1) return null

  const updated = recalculateOrderTotals({
    ...all[idx],
    payments: all[idx].payments.filter((p) => p.id !== paymentId),
    updatedAt: new Date().toISOString(),
  })

  all[idx] = updated
  await writeDb(all)
  return updated
}
