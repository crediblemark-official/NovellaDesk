import {
  boolean,
  date,
  index,
  integer,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'

export const orders = pgTable(
  'orders',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    noUrut: serial('no_urut').notNull(),
    pembawaNaskah: text('pembawa_naskah').notNull(),
    namaPenulis: text('nama_penulis').notNull(),
    judul: text('judul').notNull(),
    jumlahHalaman: integer('jumlah_halaman').notNull().default(0),
    ukuran: text('ukuran').notNull().default('A5'),
    jumlahCetak: integer('jumlah_cetak').notNull().default(0),
    cetakDummyQty: integer('cetak_dummy_qty').notNull().default(0),
    sertifikatKet: text('sertifikat_ket').notNull().default(''),
    lainLain: text('lain_lain').notNull().default(''),
    totalTagihanSementara: numeric('total_tagihan_sementara', {
      precision: 14,
      scale: 0,
    })
      .notNull()
      .default('0'),
    totalTerbayar: numeric('total_terbayar', { precision: 14, scale: 0 })
      .notNull()
      .default('0'),
    kekurangan: numeric('kekurangan', { precision: 14, scale: 0 })
      .notNull()
      .default('0'),
    statusPembayaran: text('status_pembayaran').notNull().default('BELUM_DP'),
    tanggalMasuk: date('tanggal_masuk').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_orders_tanggal_masuk').on(table.tanggalMasuk),
    index('idx_orders_status').on(table.statusPembayaran),
    index('idx_orders_judul').on(table.judul),
  ],
)

// Integritas referensial dikelola di application layer (no DB FOREIGN KEY)
export const requestItems = pgTable(
  'request_items',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    orderId: uuid('order_id').notNull(),
    kategori: text('kategori').notNull(), // 'COVER' | 'LAYOUT'
    urutan: integer('urutan').notNull().default(1),
    deskripsi: text('deskripsi').notNull(),
    selesai: boolean('selesai').notNull().default(false),
  },
  (table) => [index('idx_request_items_order_id').on(table.orderId)],
)

export const revisions = pgTable(
  'revisions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    orderId: uuid('order_id').notNull(),
    kategori: text('kategori').notNull(), // 'COVER' | 'LAYOUT'
    revisiKe: integer('revisi_ke').notNull().default(1),
    tanggalRevisi: date('tanggal_revisi').notNull(),
    catatan: text('catatan').notNull().default(''),
  },
  (table) => [index('idx_revisions_order_id').on(table.orderId)],
)

export const merchandiseItems = pgTable(
  'merchandise_items',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    orderId: uuid('order_id').notNull(),
    namaItem: text('nama_item').notNull(),
    jumlah: integer('jumlah').notNull().default(1),
    satuan: text('satuan').notNull().default('pcs'),
    hargaSatuan: numeric('harga_satuan', { precision: 14, scale: 0 })
      .notNull()
      .default('0'),
  },
  (table) => [index('idx_merchandise_order_id').on(table.orderId)],
)

export const payments = pgTable(
  'payments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    orderId: uuid('order_id').notNull(),
    jenis: text('jenis').notNull(), // 'DP' | 'CICILAN' | 'PELUNASAN'
    nominal: numeric('nominal', { precision: 14, scale: 0 }).notNull(),
    tanggalBayar: date('tanggal_bayar').notNull(),
    catatan: text('catatan').notNull().default(''),
  },
  (table) => [
    index('idx_payments_order_id').on(table.orderId),
    index('idx_payments_tanggal').on(table.tanggalBayar),
  ],
)

export const paymentProofs = pgTable(
  'payment_proofs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    paymentId: uuid('payment_id').notNull(),
    fileUrl: text('file_url').notNull(),
    fileName: text('file_name').notNull(),
    uploadedAt: timestamp('uploaded_at').defaultNow().notNull(),
  },
  (table) => [index('idx_payment_proofs_payment_id').on(table.paymentId)],
)
