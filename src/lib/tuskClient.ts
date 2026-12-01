import type {
  MerchandiseItem,
  OrderFilters,
  OrderRecord,
  OrderSummary,
  OrdersResponse,
  PaymentProof,
  PaymentRecord,
  PaymentStatus,
  PaymentType,
  RequestCategory,
  RequestItem,
  RevisionItem,
} from '../types/novella'

const TUSK_URL = (import.meta.env.VITE_TUSK_DATA_URL as string | undefined)?.replace(/\/$/, '') ?? ''
const TUSK_KEY = (import.meta.env.VITE_TUSK_DATA_KEY as string | undefined) ?? ''

export const isTuskEnabled = Boolean(TUSK_URL && TUSK_KEY)

function tuskHeaders(extra?: Record<string, string>): Record<string, string> {
  return {
    apikey: TUSK_KEY,
    'Content-Type': 'application/json',
    ...extra,
  }
}

async function tuskFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${TUSK_URL}${path}`, {
    ...init,
    headers: tuskHeaders(init?.headers as Record<string, string> | undefined),
  })
  if (!res.ok) {
    const errBody = await res.text().catch(() => '')
    throw new Error(`TuskPG error (${res.status}): ${errBody || res.statusText}`)
  }
  if (res.status === 204) return undefined as T
  const json = (await res.json()) as T | { data: T }
  if (json && typeof json === 'object' && 'data' in json) {
    return json.data
  }
  return json as T
}

interface DbOrderRow {
  id: string
  no_urut: number
  pembawa_naskah: string
  nama_penulis: string
  judul: string
  jumlah_halaman: number
  ukuran: string
  jumlah_cetak: number
  cetak_dummy_qty: number
  sertifikat_ket: string
  lain_lain: string
  total_tagihan_sementara: string | number
  total_terbayar: string | number
  kekurangan: string | number
  status_pembayaran: string
  tanggal_masuk: string
  created_at: string
  updated_at: string
}

interface DbRequestRow {
  id: string
  order_id: string
  kategori: string
  urutan: number
  deskripsi: string
  selesai: boolean
}

interface DbRevisionRow {
  id: string
  order_id: string
  kategori: string
  revisi_ke: number
  tanggal_revisi: string
  catatan: string
}

interface DbMerchRow {
  id: string
  order_id: string
  nama_item: string
  jumlah: number
  satuan: string
  harga_satuan: string | number
}

interface DbPaymentRow {
  id: string
  order_id: string
  jenis: string
  nominal: string | number
  tanggal_bayar: string
  catatan: string
}

interface DbProofRow {
  id: string
  payment_id: string
  file_url: string
  file_name: string
  uploaded_at: string
}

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
  if (granularity === 'month' || granularity === 'year') return dateStr.startsWith(dateValue)
  return true
}

function recalculateOrder(order: OrderRecord): OrderRecord {
  const totalTerbayar = order.payments.reduce((sum, p) => sum + Number(p.nominal || 0), 0)
  const totalTagihan = Math.max(0, Number(order.totalTagihanSementara || 0))
  const kekurangan = Math.max(0, totalTagihan - totalTerbayar)

  let statusPembayaran: PaymentStatus = 'BELUM_DP'
  const hasDp = order.payments.some((p) => p.jenis === 'DP' && p.nominal > 0)
  const hasPelunasan = order.payments.some((p) => p.jenis === 'PELUNASAN' && p.nominal > 0)

  if ((totalTagihan > 0 && kekurangan === 0) || (hasPelunasan && kekurangan === 0)) {
    statusPembayaran = 'LUNAS'
  } else if (
    order.payments.length > 1 ||
    (order.payments.some((p) => p.jenis === 'CICILAN') && totalTerbayar > 0)
  ) {
    statusPembayaran = 'CICILAN'
  } else if (hasDp || totalTerbayar > 0) {
    statusPembayaran = 'DP'
  }

  return { ...order, totalTagihanSementara: totalTagihan, totalTerbayar, kekurangan, statusPembayaran }
}

async function fetchAllHydratedOrders(): Promise<OrderRecord[]> {
  const [ordRows, reqRows, revRows, merchRows, payRows, proofRows] = await Promise.all([
    tuskFetch<DbOrderRow[]>('/orders?order=no_urut.asc'),
    tuskFetch<DbRequestRow[]>('/request_items'),
    tuskFetch<DbRevisionRow[]>('/revisions'),
    tuskFetch<DbMerchRow[]>('/merchandise_items'),
    tuskFetch<DbPaymentRow[]>('/payments'),
    tuskFetch<DbProofRow[]>('/payment_proofs'),
  ])

  const proofsByPay = new Map<string, PaymentProof[]>()
  for (const pf of proofRows) {
    const list = proofsByPay.get(pf.payment_id) ?? []
    list.push({
      id: pf.id,
      paymentId: pf.payment_id,
      fileUrl: pf.file_url,
      fileName: pf.file_name,
      uploadedAt: pf.uploaded_at,
    })
    proofsByPay.set(pf.payment_id, list)
  }

  return ordRows.map((o) =>
    recalculateOrder({
      id: o.id,
      noUrut: o.no_urut,
      pembawaNaskah: o.pembawa_naskah,
      namaPenulis: o.nama_penulis,
      judul: o.judul,
      jumlahHalaman: o.jumlah_halaman,
      ukuran: o.ukuran,
      jumlahCetak: o.jumlah_cetak,
      cetakDummyQty: o.cetak_dummy_qty,
      sertifikatKet: o.sertifikat_ket,
      lainLain: o.lain_lain,
      totalTagihanSementara: Number(o.total_tagihan_sementara),
      totalTerbayar: Number(o.total_terbayar),
      kekurangan: Number(o.kekurangan),
      statusPembayaran: o.status_pembayaran as PaymentStatus,
      tanggalMasuk: String(o.tanggal_masuk || '').slice(0, 10),
      createdAt: o.created_at,
      updatedAt: o.updated_at,
      requests: reqRows
        .filter((r) => r.order_id === o.id)
        .map<RequestItem>((r) => ({
          id: r.id,
          orderId: r.order_id,
          kategori: r.kategori as RequestCategory,
          urutan: r.urutan,
          deskripsi: r.deskripsi,
          selesai: r.selesai,
        })),
      revisions: revRows
        .filter((r) => r.order_id === o.id)
        .map<RevisionItem>((r) => ({
          id: r.id,
          orderId: r.order_id,
          kategori: r.kategori as RequestCategory,
          revisiKe: r.revisi_ke,
          tanggalRevisi: String(r.tanggal_revisi || '').slice(0, 10),
          catatan: r.catatan,
        })),
      merchandise: merchRows
        .filter((m) => m.order_id === o.id)
        .map<MerchandiseItem>((m) => ({
          id: m.id,
          orderId: m.order_id,
          namaItem: m.nama_item,
          jumlah: m.jumlah,
          satuan: m.satuan,
          hargaSatuan: Number(m.harga_satuan),
        })),
      payments: payRows
        .filter((p) => p.order_id === o.id)
        .map<PaymentRecord>((p) => ({
          id: p.id,
          orderId: p.order_id,
          jenis: p.jenis as PaymentType,
          nominal: Number(p.nominal),
          tanggalBayar: String(p.tanggal_bayar || '').slice(0, 10),
          catatan: p.catatan,
          proofs: proofsByPay.get(p.id) ?? [],
        })),
    }),
  )
}

export async function tuskListOrders(filters: OrderFilters): Promise<OrdersResponse> {
  const all = await fetchAllHydratedOrders()
  const q = filters.search?.trim().toLowerCase() ?? ''

  const items = all.filter((order) => {
    if (q) {
      const hay = `${order.judul} ${order.namaPenulis} ${order.pembawaNaskah} ${order.ukuran}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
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
        if (!matchesDateFilter(order.tanggalMasuk, filters.granularity, filters.dateValue)) return false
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
  items.sort((a, b) => {
    if (sortBy === 'no_urut') return a.noUrut - b.noUrut
    if (sortBy === 'kekurangan_desc') return b.kekurangan - a.kekurangan
    if (sortBy === 'tagihan_desc') return b.totalTagihanSementara - a.totalTagihanSementara
    if (sortBy === 'cetak_desc') return b.jumlahCetak - a.jumlahCetak
    return b.tanggalMasuk.localeCompare(a.tanggalMasuk) || b.noUrut - a.noUrut
  })

  const summary = items.reduce<OrderSummary>(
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

  return { items, summary, mode: 'postgres', storageMode: 's3' }
}

export async function tuskCreateOrder(
  payload: Omit<
    OrderRecord,
    'id' | 'noUrut' | 'totalTerbayar' | 'kekurangan' | 'statusPembayaran' | 'createdAt' | 'updatedAt'
  >,
): Promise<OrderRecord> {
  const [inserted] = await tuskFetch<DbOrderRow[]>('/orders', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
      pembawa_naskah: payload.pembawaNaskah,
      nama_penulis: payload.namaPenulis,
      judul: payload.judul,
      jumlah_halaman: payload.jumlahHalaman,
      ukuran: payload.ukuran,
      jumlah_cetak: payload.jumlahCetak,
      cetak_dummy_qty: payload.cetakDummyQty,
      sertifikat_ket: payload.sertifikatKet,
      lain_lain: payload.lainLain,
      total_tagihan_sementara: payload.totalTagihanSementara,
      total_terbayar: 0,
      kekurangan: payload.totalTagihanSementara,
      status_pembayaran: 'BELUM_DP',
      tanggal_masuk: payload.tanggalMasuk,
    }),
  })

  if (payload.payments?.length) {
    for (const p of payload.payments) {
      const [payRow] = await tuskFetch<DbPaymentRow[]>('/payments', {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({
          order_id: inserted.id,
          jenis: p.jenis,
          nominal: p.nominal,
          tanggal_bayar: p.tanggalBayar,
          catatan: p.catatan,
        }),
      })
      if (p.proofs?.length) {
        await tuskFetch('/payment_proofs', {
          method: 'POST',
          body: JSON.stringify(
            p.proofs.map((pf) => ({
              payment_id: payRow.id,
              file_url: pf.fileUrl,
              file_name: pf.fileName,
            })),
          ),
        })
      }
    }
  }

  const all = await fetchAllHydratedOrders()
  const found = all.find((o) => o.id === inserted.id)
  if (!found) throw new Error('Order tidak ditemukan setelah disimpan')
  return found
}

export async function tuskUpdateOrder(
  id: string,
  patch: Partial<OrderRecord>,
): Promise<OrderRecord> {
  const orderPatch: Record<string, unknown> = {}
  if (patch.pembawaNaskah !== undefined) orderPatch.pembawa_naskah = patch.pembawaNaskah
  if (patch.namaPenulis !== undefined) orderPatch.nama_penulis = patch.namaPenulis
  if (patch.judul !== undefined) orderPatch.judul = patch.judul
  if (patch.jumlahHalaman !== undefined) orderPatch.jumlah_halaman = patch.jumlahHalaman
  if (patch.ukuran !== undefined) orderPatch.ukuran = patch.ukuran
  if (patch.jumlahCetak !== undefined) orderPatch.jumlah_cetak = patch.jumlahCetak
  if (patch.cetakDummyQty !== undefined) orderPatch.cetak_dummy_qty = patch.cetakDummyQty
  if (patch.sertifikatKet !== undefined) orderPatch.sertifikat_ket = patch.sertifikatKet
  if (patch.lainLain !== undefined) orderPatch.lain_lain = patch.lainLain
  if (patch.totalTagihanSementara !== undefined) {
    orderPatch.total_tagihan_sementara = patch.totalTagihanSementara
  }
  if (patch.tanggalMasuk !== undefined) orderPatch.tanggal_masuk = patch.tanggalMasuk

  if (Object.keys(orderPatch).length > 0) {
    await tuskFetch(`/orders?id=eq.${id}`, {
      method: 'PATCH',
      body: JSON.stringify(orderPatch),
    })
  }

  if (patch.requests) {
    await tuskFetch(`/request_items?order_id=eq.${id}`, { method: 'DELETE' })
    if (patch.requests.length > 0) {
      await tuskFetch('/request_items', {
        method: 'POST',
        body: JSON.stringify(
          patch.requests.map((r, i) => ({
            order_id: id,
            kategori: r.kategori,
            urutan: r.urutan || i + 1,
            deskripsi: r.deskripsi,
            selesai: r.selesai,
          })),
        ),
      })
    }
  }

  if (patch.revisions) {
    await tuskFetch(`/revisions?order_id=eq.${id}`, { method: 'DELETE' })
    if (patch.revisions.length > 0) {
      await tuskFetch('/revisions', {
        method: 'POST',
        body: JSON.stringify(
          patch.revisions.map((r) => ({
            order_id: id,
            kategori: r.kategori,
            revisi_ke: r.revisiKe,
            tanggal_revisi: r.tanggalRevisi,
            catatan: r.catatan,
          })),
        ),
      })
    }
  }

  if (patch.merchandise) {
    await tuskFetch(`/merchandise_items?order_id=eq.${id}`, { method: 'DELETE' })
    if (patch.merchandise.length > 0) {
      await tuskFetch('/merchandise_items', {
        method: 'POST',
        body: JSON.stringify(
          patch.merchandise.map((m) => ({
            order_id: id,
            nama_item: m.namaItem,
            jumlah: m.jumlah,
            satuan: m.satuan,
            harga_satuan: m.hargaSatuan || 0,
          })),
        ),
      })
    }
  }

  const all = await fetchAllHydratedOrders()
  const found = all.find((o) => o.id === id)
  if (!found) throw new Error('Order tidak ditemukan')
  return found
}

export async function tuskDeleteOrder(id: string): Promise<void> {
  const pays = await tuskFetch<DbPaymentRow[]>(`/payments?order_id=eq.${id}`)
  for (const p of pays) {
    await tuskFetch(`/payment_proofs?payment_id=eq.${p.id}`, { method: 'DELETE' })
  }
  await Promise.all([
    tuskFetch(`/payments?order_id=eq.${id}`, { method: 'DELETE' }),
    tuskFetch(`/request_items?order_id=eq.${id}`, { method: 'DELETE' }),
    tuskFetch(`/revisions?order_id=eq.${id}`, { method: 'DELETE' }),
    tuskFetch(`/merchandise_items?order_id=eq.${id}`, { method: 'DELETE' }),
  ])
  await tuskFetch(`/orders?id=eq.${id}`, { method: 'DELETE' })
}

export async function tuskAddPayment(
  orderId: string,
  payload: {
    jenis: PaymentType
    nominal: number
    tanggalBayar: string
    catatan: string
    proofs: PaymentProof[]
  },
): Promise<OrderRecord> {
  const [payRow] = await tuskFetch<DbPaymentRow[]>('/payments', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
      order_id: orderId,
      jenis: payload.jenis,
      nominal: payload.nominal,
      tanggal_bayar: payload.tanggalBayar,
      catatan: payload.catatan,
    }),
  })

  if (payload.proofs?.length) {
    await tuskFetch('/payment_proofs', {
      method: 'POST',
      body: JSON.stringify(
        payload.proofs.map((pf) => ({
          payment_id: payRow.id,
          file_url: pf.fileUrl,
          file_name: pf.fileName,
        })),
      ),
    })
  }

  const all = await fetchAllHydratedOrders()
  const found = all.find((o) => o.id === orderId)
  if (!found) throw new Error('Order tidak ditemukan')
  return found
}

export async function tuskDeletePayment(orderId: string, paymentId: string): Promise<OrderRecord> {
  await tuskFetch(`/payment_proofs?payment_id=eq.${paymentId}`, { method: 'DELETE' })
  await tuskFetch(`/payments?id=eq.${paymentId}`, { method: 'DELETE' })
  const all = await fetchAllHydratedOrders()
  const found = all.find((o) => o.id === orderId)
  if (!found) throw new Error('Order tidak ditemukan')
  return found
}
