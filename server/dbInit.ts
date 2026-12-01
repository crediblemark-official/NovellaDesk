import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import {
  merchandiseItems,
  orders,
  paymentProofs,
  payments,
  requestItems,
  revisions,
} from './schema'
import { SEED_ORDERS } from './seed'

async function main() {
  const url = process.env.DATABASE_URL
  if (!url) {
    console.error('DATABASE_URL belum diatur di .env')
    process.exit(1)
  }

  const sql = postgres(url, { prepare: false })
  const db = drizzle(sql)

  await sql`
    CREATE TABLE IF NOT EXISTS orders (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      no_urut serial NOT NULL,
      pembawa_naskah text NOT NULL,
      nama_penulis text NOT NULL,
      judul text NOT NULL,
      jumlah_halaman integer NOT NULL DEFAULT 0,
      ukuran text NOT NULL DEFAULT 'A5',
      jumlah_cetak integer NOT NULL DEFAULT 0,
      cetak_dummy_qty integer NOT NULL DEFAULT 0,
      sertifikat_ket text NOT NULL DEFAULT '',
      lain_lain text NOT NULL DEFAULT '',
      total_tagihan_sementara numeric(14,0) NOT NULL DEFAULT 0,
      total_terbayar numeric(14,0) NOT NULL DEFAULT 0,
      kekurangan numeric(14,0) NOT NULL DEFAULT 0,
      status_pembayaran text NOT NULL DEFAULT 'BELUM_DP',
      tanggal_masuk date NOT NULL,
      created_at timestamp NOT NULL DEFAULT now(),
      updated_at timestamp NOT NULL DEFAULT now()
    )
  `
  await sql`CREATE INDEX IF NOT EXISTS idx_orders_tanggal_masuk ON orders (tanggal_masuk)`
  await sql`CREATE INDEX IF NOT EXISTS idx_orders_status ON orders (status_pembayaran)`
  await sql`CREATE INDEX IF NOT EXISTS idx_orders_judul ON orders (judul)`

  await sql`
    CREATE TABLE IF NOT EXISTS request_items (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      order_id uuid NOT NULL,
      kategori text NOT NULL,
      urutan integer NOT NULL DEFAULT 1,
      deskripsi text NOT NULL,
      selesai boolean NOT NULL DEFAULT false
    )
  `
  await sql`CREATE INDEX IF NOT EXISTS idx_request_items_order_id ON request_items (order_id)`

  await sql`
    CREATE TABLE IF NOT EXISTS revisions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      order_id uuid NOT NULL,
      kategori text NOT NULL,
      revisi_ke integer NOT NULL DEFAULT 1,
      tanggal_revisi date NOT NULL,
      catatan text NOT NULL DEFAULT ''
    )
  `
  await sql`CREATE INDEX IF NOT EXISTS idx_revisions_order_id ON revisions (order_id)`

  await sql`
    CREATE TABLE IF NOT EXISTS merchandise_items (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      order_id uuid NOT NULL,
      nama_item text NOT NULL,
      jumlah integer NOT NULL DEFAULT 1,
      satuan text NOT NULL DEFAULT 'pcs',
      harga_satuan numeric(14,0) NOT NULL DEFAULT 0
    )
  `
  await sql`CREATE INDEX IF NOT EXISTS idx_merchandise_order_id ON merchandise_items (order_id)`

  await sql`
    CREATE TABLE IF NOT EXISTS payments (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      order_id uuid NOT NULL,
      jenis text NOT NULL,
      nominal numeric(14,0) NOT NULL,
      tanggal_bayar date NOT NULL,
      catatan text NOT NULL DEFAULT ''
    )
  `
  await sql`CREATE INDEX IF NOT EXISTS idx_payments_order_id ON payments (order_id)`
  await sql`CREATE INDEX IF NOT EXISTS idx_payments_tanggal ON payments (tanggal_bayar)`

  await sql`
    CREATE TABLE IF NOT EXISTS payment_proofs (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      payment_id uuid NOT NULL,
      file_url text NOT NULL,
      file_name text NOT NULL,
      uploaded_at timestamp NOT NULL DEFAULT now()
    )
  `
  await sql`CREATE INDEX IF NOT EXISTS idx_payment_proofs_payment_id ON payment_proofs (payment_id)`

  const existing = await db.select({ id: orders.id }).from(orders).limit(1)
  if (existing.length === 0) {
    await db.transaction(async (tx) => {
      for (const item of SEED_ORDERS) {
        const [ord] = await tx
          .insert(orders)
          .values({
            pembawaNaskah: item.pembawaNaskah,
            namaPenulis: item.namaPenulis,
            judul: item.judul,
            jumlahHalaman: item.jumlahHalaman,
            ukuran: item.ukuran,
            jumlahCetak: item.jumlahCetak,
            cetakDummyQty: item.cetakDummyQty,
            sertifikatKet: item.sertifikatKet,
            lainLain: item.lainLain,
            totalTagihanSementara: String(item.totalTagihanSementara),
            totalTerbayar: String(item.totalTerbayar),
            kekurangan: String(item.kekurangan),
            statusPembayaran: item.statusPembayaran,
            tanggalMasuk: item.tanggalMasuk,
          })
          .returning()

        if (item.requests.length > 0) {
          await tx.insert(requestItems).values(
            item.requests.map((r) => ({
              orderId: ord.id,
              kategori: r.kategori,
              urutan: r.urutan,
              deskripsi: r.deskripsi,
              selesai: r.selesai,
            })),
          )
        }
        if (item.revisions.length > 0) {
          await tx.insert(revisions).values(
            item.revisions.map((r) => ({
              orderId: ord.id,
              kategori: r.kategori,
              revisiKe: r.revisiKe,
              tanggalRevisi: r.tanggalRevisi,
              catatan: r.catatan,
            })),
          )
        }
        if (item.merchandise.length > 0) {
          await tx.insert(merchandiseItems).values(
            item.merchandise.map((m) => ({
              orderId: ord.id,
              namaItem: m.namaItem,
              jumlah: m.jumlah,
              satuan: m.satuan,
              hargaSatuan: String(m.hargaSatuan),
            })),
          )
        }
        for (const p of item.payments) {
          const [payRow] = await tx
            .insert(payments)
            .values({
              orderId: ord.id,
              jenis: p.jenis,
              nominal: String(p.nominal),
              tanggalBayar: p.tanggalBayar,
              catatan: p.catatan,
            })
            .returning()
          if (p.proofs.length > 0) {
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
    })
    console.log(`[dbInit] Tabel dibuat & ${SEED_ORDERS.length} data awal berhasil di-seed.`)
  } else {
    console.log('[dbInit] Tabel siap & data sudah ada (skip seed).')
  }

  await sql.end()
}

void main()
