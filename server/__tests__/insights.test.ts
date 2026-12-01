import { describe, expect, test } from 'bun:test'
import { computeOrderInsights } from '../../src/lib/insights'
import { SEED_ORDERS } from '../seed'

describe('computeOrderInsights', () => {
  test('menghitung rasio penagihan, pembawa naskah, ukuran, dan top piutang', () => {
    const ins = computeOrderInsights(SEED_ORDERS)
    expect(ins.totalOrders).toBe(4)
    expect(ins.totalBilled).toBe(10400000)
    expect(ins.totalPaid).toBe(5500000)
    expect(ins.totalRemaining).toBe(4900000)
    expect(ins.collectionRatePct).toBe(53)
    expect(ins.byCarrier[0].name).toBe('Irawati')
    expect(ins.byCarrier[0].ordersCount).toBe(2)
    expect(ins.topReceivables.length).toBe(3)
    expect(ins.topReceivables[0].judul).toBe('Metodologi Riset Kualitatif Modern')
  })

  test('menangani array kosong tanpa NaN', () => {
    const ins = computeOrderInsights([])
    expect(ins.collectionRatePct).toBe(0)
    expect(ins.avgBillPerOrder).toBe(0)
    expect(ins.byCarrier).toEqual([])
  })
})
