import { asc, eq, inArray } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import type {
  OrderFilters,
  OrderRecord,
  PaymentProof,
  PaymentRecord,
  PaymentStatus,
  RequestCategory,
} from '../src/types/novella'
import {
  merchandiseItems,
  orders,
  paymentProofs,
  payments,
  requestItems,
  revisions,
} from './schema'
import { filterAndSummarizeOrders, recalculateOrderTotals } from './store'

let cachedDb: ReturnType<typeof drizzle> | null = null

function getDb() {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error('DATABASE_URL is not configured')
  if (!cachedDb) {
    const client = postgres(url, { prepare: false })
    cachedDb = drizzle(client)
  }
  return cachedDb
}

async function hydrateOrders(db: ReturnType<typeof drizzle>): Promise<OrderRecord[]> {
  const orderRows = await db.select().from(orders).orderBy(asc(orders.noUrut), asc(orders.id))
  if (orderRows.length === 0) return []

  const orderIds = orderRows.map((o) => o.id)
  const [reqRows, revRows, merchRows, payRows] = await Promise.all([
    db.select().from(requestItems).where(inArray(requestItems.orderId, orderIds)),
    db.select().from(revisions).where(inArray(revisions.orderId, orderIds)),
    db.select().from(merchandiseItems).where(inArray(merchandiseItems.orderId, orderIds)),
    db.select().from(payments).where(inArray(payments.orderId, orderIds)),
  ])

  const paymentIds = payRows.map((p) => p.id)
  const proofRows =
    paymentIds.length > 0
      ? await db.select().from(paymentProofs).where(inArray(paymentProofs.paymentId, paymentIds))
      : []

  const proofsByPayment = new Map<string, PaymentProof[]>()
  for (const pf of proofRows) {
    const list = proofsByPayment.get(pf.paymentId) ?? []
    list.push({
      id: pf.id,
      paymentId: pf.paymentId,
      fileUrl: pf.fileUrl,
      fileName: pf.fileName,
      uploadedAt: pf.uploadedAt.toISOString(),
    })
    proofsByPayment.set(pf.paymentId, list)
  }

  return orderRows.map((o) =>
    recalculateOrderTotals({
      id: o.id,
      noUrut: o.noUrut,
      pembawaNaskah: o.pembawaNaskah,
      namaPenulis: o.namaPenulis,
      judul: o.judul,
      jumlahHalaman: o.jumlahHalaman,
      ukuran: o.ukuran,
      jumlahCetak: o.jumlahCetak,
      cetakDummyQty: o.cetakDummyQty,
      sertifikatKet: o.sertifikatKet,
      lainLain: o.lainLain,
      totalTagihanSementara: Number(o.totalTagihanSementara),
      totalTerbayar: Number(o.totalTerbayar),
      kekurangan: Number(o.kekurangan),
      statusPembayaran: o.statusPembayaran as PaymentStatus,
      tanggalMasuk: o.tanggalMasuk,
      createdAt: o.createdAt.toISOString(),
      updatedAt: o.updatedAt.toISOString(),
      requests: reqRows
        .filter((r) => r.orderId === o.id)
        .map((r) => ({
          id: r.id,
          orderId: r.orderId,
          kategori: r.kategori as RequestCategory,
          urutan: r.urutan,
          deskripsi: r.deskripsi,
          selesai: r.selesai,
        })),
      revisions: revRows
        .filter((r) => r.orderId === o.id)
        .map((r) => ({
          id: r.id,
          orderId: r.orderId,
          kategori: r.kategori as RequestCategory,
          revisiKe: r.revisiKe,
          tanggalRevisi: r.tanggalRevisi,
          catatan: r.catatan,
        })),
      merchandise: merchRows
        .filter((m) => m.orderId === o.id)
        .map((m) => ({
          id: m.id,
          orderId: m.orderId,
          namaItem: m.namaItem,
          jumlah: m.jumlah,
          satuan: m.satuan,
          hargaSatuan: Number(m.hargaSatuan),
        })),
      payments: payRows
        .filter((p) => p.orderId === o.id)
        .map((p) => ({
          id: p.id,
          orderId: p.orderId,
          jenis: p.jenis as PaymentRecord['jenis'],
          nominal: Number(p.nominal),
          tanggalBayar: p.tanggalBayar,
          catatan: p.catatan,
          proofs: proofsByPayment.get(p.id) ?? [],
        })),
    }),
  )
}

export async function pgListOrders(filters: OrderFilters) {
  const db = getDb()
  const all = await hydrateOrders(db)
  return filterAndSummarizeOrders(all, filters)
}

export async function pgCreateOrder(
  payload: Omit<
    OrderRecord,
    'id' | 'noUrut' | 'totalTerbayar' | 'kekurangan' | 'statusPembayaran' | 'createdAt' | 'updatedAt'
  >,
): Promise<OrderRecord> {
  const db = getDb()
  const createdId = await db.transaction(async (tx) => {
    const [inserted] = await tx
      .insert(orders)
      .values({
        pembawaNaskah: payload.pembawaNaskah,
        namaPenulis: payload.namaPenulis,
        judul: payload.judul,
        jumlahHalaman: payload.jumlahHalaman,
        ukuran: payload.ukuran,
        jumlahCetak: payload.jumlahCetak,
        cetakDummyQty: payload.cetakDummyQty,
        sertifikatKet: payload.sertifikatKet,
        lainLain: payload.lainLain,
        totalTagihanSementara: String(payload.totalTagihanSementara),
        totalTerbayar: '0',
        kekurangan: String(payload.totalTagihanSementara),
        statusPembayaran: 'BELUM_DP',
        tanggalMasuk: payload.tanggalMasuk,
      })
      .returning()

    const orderId = inserted.id
    if (payload.payments?.length) {
      for (const p of payload.payments) {
        const [payRow] = await tx
          .insert(payments)
          .values({
            orderId,
            jenis: p.jenis,
            nominal: String(p.nominal),
            tanggalBayar: p.tanggalBayar,
            catatan: p.catatan,
          })
          .returning()
        if (p.proofs?.length) {
          await tx.insert(paymentProofs).values(
            p.proofs.map((pf) => ({
              paymentId: payRow.id,
              fileUrl: pf.fileUrl,
              fileName: pf.fileName,
            })),
          )
        }
      }
    }
    return orderId
  })

  const all = await hydrateOrders(db)
  const found = all.find((o) => o.id === createdId)
  if (!found) throw new Error('Order creation failed')
  return found
}

export async function pgUpdateOrder(
  id: string,
  patch: Partial<OrderRecord>,
): Promise<OrderRecord | null> {
  const db = getDb()
  await db.transaction(async (tx) => {
    const [existing] = await tx.select().from(orders).where(eq(orders.id, id))
    if (!existing) return

    await tx
      .update(orders)
      .set({
        pembawaNaskah: patch.pembawaNaskah ?? existing.pembawaNaskah,
        namaPenulis: patch.namaPenulis ?? existing.namaPenulis,
        judul: patch.judul ?? existing.judul,
        jumlahHalaman: patch.jumlahHalaman ?? existing.jumlahHalaman,
        ukuran: patch.ukuran ?? existing.ukuran,
        jumlahCetak: patch.jumlahCetak ?? existing.jumlahCetak,
        cetakDummyQty: patch.cetakDummyQty ?? existing.cetakDummyQty,
        sertifikatKet: patch.sertifikatKet ?? existing.sertifikatKet,
        lainLain: patch.lainLain ?? existing.lainLain,
        totalTagihanSementara:
          patch.totalTagihanSementara != null
            ? String(patch.totalTagihanSementara)
            : existing.totalTagihanSementara,
        tanggalMasuk: patch.tanggalMasuk ?? existing.tanggalMasuk,
        updatedAt: new Date(),
      })
      .where(eq(orders.id, id))

    if (patch.requests) {
      await tx.delete(requestItems).where(eq(requestItems.orderId, id))
      if (patch.requests.length > 0) {
        await tx.insert(requestItems).values(
          patch.requests.map((r, i) => ({
            orderId: id,
            kategori: r.kategori,
            urutan: r.urutan || i + 1,
            deskripsi: r.deskripsi,
            selesai: r.selesai,
          })),
        )
      }
    }

    if (patch.revisions) {
      await tx.delete(revisions).where(eq(revisions.orderId, id))
      if (patch.revisions.length > 0) {
        await tx.insert(revisions).values(
          patch.revisions.map((r) => ({
            orderId: id,
            kategori: r.kategori,
            revisiKe: r.revisiKe,
            tanggalRevisi: r.tanggalRevisi,
            catatan: r.catatan,
          })),
        )
      }
    }

    if (patch.merchandise) {
      await tx.delete(merchandiseItems).where(eq(merchandiseItems.orderId, id))
      if (patch.merchandise.length > 0) {
        await tx.insert(merchandiseItems).values(
          patch.merchandise.map((m) => ({
            orderId: id,
            namaItem: m.namaItem,
            jumlah: m.jumlah,
            satuan: m.satuan,
            hargaSatuan: String(m.hargaSatuan || 0),
          })),
        )
      }
    }
  })

  const all = await hydrateOrders(db)
  return all.find((o) => o.id === id) ?? null
}

export async function pgDeleteOrder(id: string): Promise<boolean> {
  const db = getDb()
  return db.transaction(async (tx) => {
    const payRows = await tx.select({ id: payments.id }).from(payments).where(eq(payments.orderId, id))
    if (payRows.length > 0) {
      await tx.delete(paymentProofs).where(
        inArray(
          paymentProofs.paymentId,
          payRows.map((p) => p.id),
        ),
      )
    }
    await tx.delete(payments).where(eq(payments.orderId, id))
    await tx.delete(requestItems).where(eq(requestItems.orderId, id))
    await tx.delete(revisions).where(eq(revisions.orderId, id))
    await tx.delete(merchandiseItems).where(eq(merchandiseItems.orderId, id))
    const deleted = await tx.delete(orders).where(eq(orders.id, id)).returning({ id: orders.id })
    return deleted.length > 0
  })
}

export async function pgAddPaymentToOrder(
  orderId: string,
  payment: Omit<PaymentRecord, 'id' | 'orderId'>,
): Promise<OrderRecord | null> {
  const db = getDb()
  await db.transaction(async (tx) => {
    const [payRow] = await tx
      .insert(payments)
      .values({
        orderId,
        jenis: payment.jenis,
        nominal: String(payment.nominal),
        tanggalBayar: payment.tanggalBayar,
        catatan: payment.catatan,
      })
      .returning()

    if (payment.proofs?.length) {
      await tx.insert(paymentProofs).values(
        payment.proofs.map((pf) => ({
          paymentId: payRow.id,
          fileUrl: pf.fileUrl,
          fileName: pf.fileName,
        })),
      )
    }
  })

  const all = await hydrateOrders(db)
  return all.find((o) => o.id === orderId) ?? null
}

export async function pgDeletePaymentFromOrder(
  orderId: string,
  paymentId: string,
): Promise<OrderRecord | null> {
  const db = getDb()
  await db.transaction(async (tx) => {
    await tx.delete(paymentProofs).where(eq(paymentProofs.paymentId, paymentId))
    await tx.delete(payments).where(eq(payments.id, paymentId))
  })
  const all = await hydrateOrders(db)
  return all.find((o) => o.id === orderId) ?? null
}
