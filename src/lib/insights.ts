import type { OrderRecord, PaymentStatus } from '../types/novella'

export interface CarrierStat {
  name: string
  ordersCount: number
  totalCopies: number
  totalBilled: number
  totalPaid: number
  totalRemaining: number
}

export interface SizeStat {
  ukuran: string
  count: number
  totalCopies: number
}

export interface StatusStat {
  status: PaymentStatus
  count: number
  totalBilled: number
  totalRemaining: number
}

export interface OrderInsights {
  totalOrders: number
  totalCopies: number
  totalBilled: number
  totalPaid: number
  totalRemaining: number
  collectionRatePct: number
  avgBillPerOrder: number
  avgCopiesPerOrder: number
  avgRevisionsPerOrder: number
  totalMerchItems: number
  byStatus: StatusStat[]
  byCarrier: CarrierStat[]
  bySize: SizeStat[]
  topReceivables: OrderRecord[]
}

export function computeOrderInsights(orders: OrderRecord[]): OrderInsights {
  const totalOrders = orders.length
  const totalCopies = orders.reduce((s, o) => s + o.jumlahCetak, 0)
  const totalBilled = orders.reduce((s, o) => s + o.totalTagihanSementara, 0)
  const totalPaid = orders.reduce((s, o) => s + o.totalTerbayar, 0)
  const totalRemaining = orders.reduce((s, o) => s + o.kekurangan, 0)

  const collectionRatePct = totalBilled > 0 ? Math.round((totalPaid / totalBilled) * 100) : 0
  const avgBillPerOrder = totalOrders > 0 ? Math.round(totalBilled / totalOrders) : 0
  const avgCopiesPerOrder = totalOrders > 0 ? Math.round(totalCopies / totalOrders) : 0
  const totalRevisions = orders.reduce((s, o) => s + o.revisions.length, 0)
  const avgRevisionsPerOrder =
    totalOrders > 0 ? Math.round((totalRevisions / totalOrders) * 10) / 10 : 0
  const totalMerchItems = orders.reduce(
    (s, o) => s + o.merchandise.reduce((ms, m) => ms + m.jumlah, 0),
    0,
  )

  const statusOrder: PaymentStatus[] = ['LUNAS', 'CICILAN', 'DP', 'BELUM_DP']
  const byStatus: StatusStat[] = statusOrder.map((status) => {
    const matching = orders.filter((o) => o.statusPembayaran === status)
    return {
      status,
      count: matching.length,
      totalBilled: matching.reduce((s, o) => s + o.totalTagihanSementara, 0),
      totalRemaining: matching.reduce((s, o) => s + o.kekurangan, 0),
    }
  })

  const carrierMap = new Map<string, CarrierStat>()
  for (const o of orders) {
    const key = o.pembawaNaskah.trim() || '-'
    const existing = carrierMap.get(key) ?? {
      name: key,
      ordersCount: 0,
      totalCopies: 0,
      totalBilled: 0,
      totalPaid: 0,
      totalRemaining: 0,
    }
    existing.ordersCount += 1
    existing.totalCopies += o.jumlahCetak
    existing.totalBilled += o.totalTagihanSementara
    existing.totalPaid += o.totalTerbayar
    existing.totalRemaining += o.kekurangan
    carrierMap.set(key, existing)
  }
  const byCarrier = Array.from(carrierMap.values()).sort(
    (a, b) => b.totalBilled - a.totalBilled,
  )

  const sizeMap = new Map<string, SizeStat>()
  for (const o of orders) {
    const key = o.ukuran || 'Lainnya'
    const existing = sizeMap.get(key) ?? { ukuran: key, count: 0, totalCopies: 0 }
    existing.count += 1
    existing.totalCopies += o.jumlahCetak
    sizeMap.set(key, existing)
  }
  const bySize = Array.from(sizeMap.values()).sort((a, b) => b.totalCopies - a.totalCopies)

  const topReceivables = [...orders]
    .filter((o) => o.kekurangan > 0)
    .sort((a, b) => b.kekurangan - a.kekurangan)
    .slice(0, 6)

  return {
    totalOrders,
    totalCopies,
    totalBilled,
    totalPaid,
    totalRemaining,
    collectionRatePct,
    avgBillPerOrder,
    avgCopiesPerOrder,
    avgRevisionsPerOrder,
    totalMerchItems,
    byStatus,
    byCarrier,
    bySize,
    topReceivables,
  }
}
