import type { PaymentStatus } from '../types/novella'

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? ''

export function apiUrl(path: string): string {
  if (path.startsWith('http://') || path.startsWith('https://')) return path
  return `${API_BASE}${path}`
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount || 0)
}

export function formatDateId(dateStr: string): string {
  if (!dateStr) return '-'
  const parsed = new Date(`${dateStr}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return dateStr
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(parsed)
}

export function getStatusMeta(status: PaymentStatus): {
  label: string
  badgeClass: string
} {
  switch (status) {
    case 'LUNAS':
      return {
        label: 'Lunas',
        badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      }
    case 'CICILAN':
      return {
        label: 'Cicilan',
        badgeClass: 'bg-sky-100 text-sky-800 border-sky-200',
      }
    case 'DP':
      return {
        label: 'Sudah DP',
        badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
      }
    default:
      return {
        label: 'Belum DP',
        badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
      }
  }
}
