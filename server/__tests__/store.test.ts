import { describe, expect, test } from 'bun:test'
import { SEED_ORDERS } from '../seed'
import { filterAndSummarizeOrders, recalculateOrderTotals } from '../store'

describe('recalculateOrderTotals', () => {
  test('menghitung totalTerbayar, kekurangan, dan status LUNAS secara otomatis', () => {
    const swot = SEED_ORDERS[0]
    const result = recalculateOrderTotals(swot)
    expect(result.totalTagihanSementara).toBe(2000000)
    expect(result.totalTerbayar).toBe(2000000)
    expect(result.kekurangan).toBe(0)
    expect(result.statusPembayaran).toBe('LUNAS')
  })

  test('menghitung status DP dan kekurangan saat baru bayar DP', () => {
    const base = {
      ...SEED_ORDERS[0],
      payments: [SEED_ORDERS[0].payments[0]], // hanya DP 500rb
    }
    const result = recalculateOrderTotals(base)
    expect(result.totalTerbayar).toBe(500000)
    expect(result.kekurangan).toBe(1500000)
    expect(result.statusPembayaran).toBe('DP')
  })
})

describe('filterAndSummarizeOrders', () => {
  test('filter per bulan berdasarkan tanggal masuk', () => {
    const { items } = filterAndSummarizeOrders(SEED_ORDERS, {
      granularity: 'month',
      dateTarget: 'tanggalMasuk',
      dateValue: '2026-11',
    })
    expect(items.length).toBe(2)
    expect(items.map((i) => i.judul)).toContain('Manajemen SWOT')
  })

  test('filter per tanggal pelunasan', () => {
    const { items } = filterAndSummarizeOrders(SEED_ORDERS, {
      granularity: 'date',
      dateTarget: 'pelunasanDate',
      dateValue: '2026-11-30',
    })
    expect(items.length).toBe(1)
    expect(items[0].judul).toBe('Manajemen SWOT')
  })

  test('filter berdasarkan kekurangan > 0', () => {
    const { items, summary } = filterAndSummarizeOrders(SEED_ORDERS, {
      kekuranganFilter: 'ada_kekurangan',
    })
    expect(items.every((i) => i.kekurangan > 0)).toBe(true)
    expect(summary.totalKekurangan).toBe(2250000 + 1850000 + 800000)
  })

  test('filter berdasarkan DP dan jumlah cetak minimum', () => {
    const { items } = filterAndSummarizeOrders(SEED_ORDERS, {
      dpFilter: 'has_dp',
      minCetak: 150,
    })
    expect(items.length).toBe(2)
    expect(items.every((i) => i.jumlahCetak >= 150)).toBe(true)
  })

  test('filter pencarian judul & penulis', () => {
    const { items } = filterAndSummarizeOrders(SEED_ORDERS, {
      search: 'Johan',
    })
    expect(items.length).toBe(1)
    expect(items[0].judul).toBe('Manajemen SWOT')
  })
})
