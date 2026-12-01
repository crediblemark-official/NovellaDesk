export type RequestCategory = 'COVER' | 'LAYOUT'
export type PaymentType = 'DP' | 'CICILAN' | 'PELUNASAN'
export type PaymentStatus = 'BELUM_DP' | 'DP' | 'CICILAN' | 'LUNAS'

export type DateGranularity = 'all' | 'date' | 'week' | 'month' | 'year'
export type DateTargetField = 'tanggalMasuk' | 'dpDate' | 'pelunasanDate'

export interface RequestItem {
  id: string
  orderId: string
  kategori: RequestCategory
  urutan: number
  deskripsi: string
  selesai: boolean
}

export interface RevisionItem {
  id: string
  orderId: string
  kategori: RequestCategory
  revisiKe: number
  tanggalRevisi: string // YYYY-MM-DD
  catatan: string
}

export interface MerchandiseItem {
  id: string
  orderId: string
  namaItem: string
  jumlah: number
  satuan: string
  hargaSatuan: number
}

export interface PaymentProof {
  id: string
  paymentId: string
  fileUrl: string
  fileName: string
  uploadedAt: string
}

export interface PaymentRecord {
  id: string
  orderId: string
  jenis: PaymentType
  nominal: number
  tanggalBayar: string // YYYY-MM-DD
  catatan: string
  proofs: PaymentProof[]
}

export interface OrderRecord {
  id: string
  noUrut: number
  pembawaNaskah: string
  namaPenulis: string
  judul: string
  jumlahHalaman: number
  ukuran: string
  jumlahCetak: number
  cetakDummyQty: number
  sertifikatKet: string
  lainLain: string
  totalTagihanSementara: number
  totalTerbayar: number
  kekurangan: number
  statusPembayaran: PaymentStatus
  tanggalMasuk: string // YYYY-MM-DD
  createdAt: string
  updatedAt: string
  requests: RequestItem[]
  revisions: RevisionItem[]
  merchandise: MerchandiseItem[]
  payments: PaymentRecord[]
}

export interface OrderFilters {
  search?: string
  judul?: string
  penulis?: string
  pembawaNaskah?: string
  granularity?: DateGranularity
  dateTarget?: DateTargetField
  dateValue?: string // YYYY-MM-DD, YYYY-Www, YYYY-MM, or YYYY
  dpFilter?: 'all' | 'has_dp' | 'no_dp'
  pelunasanFilter?: 'all' | 'lunas' | 'belum_lunas'
  kekuranganFilter?: 'all' | 'ada_kekurangan' | 'nol'
  minCetak?: number | null
  maxCetak?: number | null
  sortBy?: 'newest' | 'no_urut' | 'kekurangan_desc' | 'tagihan_desc' | 'cetak_desc'
}

export interface OrderSummary {
  totalOrders: number
  totalEksemplar: number
  totalTagihan: number
  totalDp: number
  totalPelunasan: number
  totalTerbayar: number
  totalKekurangan: number
}

export interface OrdersResponse {
  items: OrderRecord[]
  summary: OrderSummary
  mode: 'postgres' | 'local-json'
  storageMode: 's3' | 'local'
}
