import { describe, expect, test } from 'bun:test'
import {
  buildWhatsAppQuote,
  calculatePrintQuote,
  snapCopyStep,
  stepCopyCount,
} from '../../src/lib/pricing'

describe('snapCopyStep & stepCopyCount', () => {
  test('kelipatan 5 untuk 5..50 dan kelipatan 10 di atas 50', () => {
    expect(snapCopyStep(3)).toBe(5)
    expect(snapCopyStep(47)).toBe(45)
    expect(snapCopyStep(54)).toBe(50)
    expect(snapCopyStep(56)).toBe(60)
    expect(stepCopyCount(45, 'up')).toBe(50)
    expect(stepCopyCount(50, 'up')).toBe(60)
    expect(stepCopyCount(60, 'down')).toBe(50)
    expect(stepCopyCount(50, 'down')).toBe(45)
  })
})

describe('calculatePrintQuote (Rumus Final Novella.id)', () => {
  test('Baseline A5 BW bp57 100 hal x 5 eks = Rp 150.000 (Normal Rp 300/hal)', () => {
    const q = calculatePrintQuote({
      size: 'A5',
      finishing: 'SOFT_COVER',
      bwPages: 100,
      bwPaperId: 'bw-a5-57',
      fcPages: 0,
      fcPaperId: 'fc-a5-bp',
      quantity: 5,
      extraCost: 0,
    })
    expect(q.bwTier).toBe('NORMAL')
    expect(q.bwRateEffective).toBe(300)
    expect(q.grandTotal).toBe(150000)
  })

  test('Transisi tier 45 eks (Normal Rp 300) vs 50 eks (Diskon Rp 200)', () => {
    const normal = calculatePrintQuote({
      size: 'A5',
      finishing: 'SOFT_COVER',
      bwPages: 100,
      bwPaperId: 'bw-a5-57',
      fcPages: 0,
      fcPaperId: 'fc-a5-bp',
      quantity: 45,
      extraCost: 0,
    })
    expect(normal.bwTier).toBe('NORMAL')
    expect(normal.grandTotal).toBe(1350000)

    const diskon = calculatePrintQuote({
      size: 'A5',
      finishing: 'SOFT_COVER',
      bwPages: 100,
      bwPaperId: 'bw-a5-57',
      fcPages: 0,
      fcPaperId: 'fc-a5-bp',
      quantity: 50,
      extraCost: 0,
    })
    expect(diskon.bwTier).toBe('DISCOUNT')
    expect(diskon.bwRateEffective).toBe(200)
    expect(diskon.grandTotal).toBe(1000000)
  })

  test('B5 BW bp57 100 hal x 10 eks = Rp 550.000', () => {
    const q = calculatePrintQuote({
      size: 'B5',
      finishing: 'SOFT_COVER',
      bwPages: 100,
      bwPaperId: 'bw-b5-57',
      fcPages: 0,
      fcPaperId: 'fc-b5-bp',
      quantity: 10,
      extraCost: 0,
    })
    expect(q.bwRateEffective).toBe(550)
    expect(q.grandTotal).toBe(550000)
  })

  test('Unesco Hard Cover BW bp57 100 hal x 5 eks = Rp 320.000', () => {
    const q = calculatePrintQuote({
      size: 'UNESCO',
      finishing: 'HARD_COVER',
      bwPages: 100,
      bwPaperId: 'bw-a5-57', // 300 - 10 = 290
      fcPages: 0,
      fcPaperId: 'fc-a5-bp',
      quantity: 5,
      extraCost: 0,
    })
    expect(q.bwRateEffective).toBe(290)
    expect(q.finishingFeePerBook).toBe(35000)
    expect(q.unitPrice).toBe(64000)
    expect(q.grandTotal).toBe(320000)
  })
})

describe('buildWhatsAppQuote', () => {
  test('menghasilkan template penawaran WhatsApp yang rapi', () => {
    const input = {
      size: 'A5' as const,
      finishing: 'SOFT_COVER' as const,
      bwPages: 100,
      bwPaperId: 'bw-a5-57',
      fcPages: 0,
      fcPaperId: 'fc-a5-bp',
      quantity: 50,
      extraCost: 0,
    }
    const quote = calculatePrintQuote(input)
    const msg = buildWhatsAppQuote(input, quote, 'Pak Johan')
    expect(msg).toContain('Halo Kak *Pak Johan*,')
    expect(msg).toContain('*Penerbit Novella*')
    expect(msg).toContain('Rp 1.000.000')
  })
})
