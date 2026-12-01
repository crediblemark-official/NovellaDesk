import type {
  OrderFilters,
  OrderRecord,
  OrdersResponse,
  PaymentProof,
  PaymentType,
} from '../types/novella'
import { apiUrl } from './format'
import {
  isTuskEnabled,
  tuskAddPayment,
  tuskCreateOrder,
  tuskDeleteOrder,
  tuskDeletePayment,
  tuskListOrders,
  tuskUpdateOrder,
} from './tuskClient'

export async function fetchOrders(filters: OrderFilters): Promise<OrdersResponse> {
  if (isTuskEnabled) return tuskListOrders(filters)

  const params = new URLSearchParams()
  if (filters.search) params.set('search', filters.search)
  if (filters.judul) params.set('judul', filters.judul)
  if (filters.penulis) params.set('penulis', filters.penulis)
  if (filters.pembawaNaskah) params.set('pembawaNaskah', filters.pembawaNaskah)
  if (filters.granularity && filters.granularity !== 'all') {
    params.set('granularity', filters.granularity)
    if (filters.dateTarget) params.set('dateTarget', filters.dateTarget)
    if (filters.dateValue) params.set('dateValue', filters.dateValue)
  }
  if (filters.dpFilter && filters.dpFilter !== 'all') params.set('dpFilter', filters.dpFilter)
  if (filters.pelunasanFilter && filters.pelunasanFilter !== 'all') {
    params.set('pelunasanFilter', filters.pelunasanFilter)
  }
  if (filters.kekuranganFilter && filters.kekuranganFilter !== 'all') {
    params.set('kekuranganFilter', filters.kekuranganFilter)
  }
  if (filters.minCetak != null) params.set('minCetak', String(filters.minCetak))
  if (filters.maxCetak != null) params.set('maxCetak', String(filters.maxCetak))
  if (filters.sortBy) params.set('sortBy', filters.sortBy)

  const res = await fetch(apiUrl(`/api/orders?${params.toString()}`))
  if (!res.ok) throw new Error('Gagal memuat data naskah & tagihan')
  return res.json()
}

export async function createOrder(
  payload: Omit<
    OrderRecord,
    'id' | 'noUrut' | 'totalTerbayar' | 'kekurangan' | 'statusPembayaran' | 'createdAt' | 'updatedAt'
  >,
): Promise<OrderRecord> {
  if (isTuskEnabled) return tuskCreateOrder(payload)

  const res = await fetch(apiUrl('/api/orders'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) throw new Error('Gagal menambahkan naskah')
  return res.json()
}

export async function updateOrder(
  id: string,
  patch: Partial<OrderRecord>,
): Promise<OrderRecord> {
  if (isTuskEnabled) return tuskUpdateOrder(id, patch)

  const res = await fetch(apiUrl(`/api/orders/${id}`), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  })
  if (!res.ok) throw new Error('Gagal memperbarui data naskah')
  return res.json()
}

export async function deleteOrder(id: string): Promise<void> {
  if (isTuskEnabled) return tuskDeleteOrder(id)

  const res = await fetch(apiUrl(`/api/orders/${id}`), { method: 'DELETE' })
  if (!res.ok) throw new Error('Gagal menghapus data naskah')
}

export async function uploadProofFiles(files: File[]): Promise<PaymentProof[]> {
  if (files.length === 0) return []
  const form = new FormData()
  for (const file of files) {
    form.append('files', file)
  }
  const res = await fetch(apiUrl('/api/uploads'), {
    method: 'POST',
    body: form,
  })
  if (!res.ok) throw new Error('Gagal mengunggah foto bukti transfer')
  const data = (await res.json()) as {
    files: Array<{ id: string; fileUrl: string; fileName: string; uploadedAt: string }>
  }
  return data.files.map((f) => ({
    id: f.id,
    paymentId: '',
    fileUrl: f.fileUrl,
    fileName: f.fileName,
    uploadedAt: f.uploadedAt,
  }))
}

export async function addPayment(
  orderId: string,
  payload: {
    jenis: PaymentType
    nominal: number
    tanggalBayar: string
    catatan: string
    proofs: PaymentProof[]
  },
): Promise<OrderRecord> {
  if (isTuskEnabled) return tuskAddPayment(orderId, payload)

  const res = await fetch(apiUrl(`/api/orders/${orderId}/payments`), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) throw new Error('Gagal menyimpan pembayaran')
  return res.json()
}

export async function deletePayment(orderId: string, paymentId: string): Promise<OrderRecord> {
  if (isTuskEnabled) return tuskDeletePayment(orderId, paymentId)

  const res = await fetch(apiUrl(`/api/orders/${orderId}/payments/${paymentId}`), {
    method: 'DELETE',
  })
  if (!res.ok) throw new Error('Gagal menghapus pembayaran')
  return res.json()
}
