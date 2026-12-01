export type BookSizeGroup = 'A6' | 'A5' | 'UNESCO' | 'B5' | 'A4'
export type FinishingType = 'SOFT_COVER' | 'HARD_COVER'

export interface BwPaperOption {
  id: string
  sizeGroup: 'A6' | 'A5_UNESCO' | 'B5_A4'
  label: string
  paper: string
  normalPrice: number // < 50 eks (5 - 45)
  discountPrice: number // >= 50 eks
}

export interface FcPaperOption {
  id: string
  sizeGroup: 'A6' | 'A5_UNESCO' | 'B5_A4'
  label: string
  paper: string
  price: number
}

export const BW_PAPER_OPTIONS: BwPaperOption[] = [
  {
    id: 'bw-a6-std',
    sizeGroup: 'A6',
    label: 'A6',
    paper: 'BP 57/72 - Hvs 70/80',
    normalPrice: 130,
    discountPrice: 115,
  },
  {
    id: 'bw-a5-57',
    sizeGroup: 'A5_UNESCO',
    label: 'A5 / Unesco',
    paper: 'BP 57 - Hvs 70',
    normalPrice: 300,
    discountPrice: 200,
  },
  {
    id: 'bw-a5-72',
    sizeGroup: 'A5_UNESCO',
    label: 'A5 / Unesco',
    paper: 'BP 72 - Hvs 80',
    normalPrice: 275,
    discountPrice: 225,
  },
  {
    id: 'bw-b5-57',
    sizeGroup: 'B5_A4',
    label: 'B5 / A4',
    paper: 'BP 57 - Hvs 70',
    normalPrice: 550,
    discountPrice: 400,
  },
  {
    id: 'bw-b5-72',
    sizeGroup: 'B5_A4',
    label: 'B5 / A4',
    paper: 'BP 72 - Hvs 80',
    normalPrice: 600,
    discountPrice: 420,
  },
]

export const FC_PAPER_OPTIONS: FcPaperOption[] = [
  { id: 'fc-a6-std', sizeGroup: 'A6', label: 'A6', paper: 'BP 57/72 - Hvs 70/80', price: 350 },
  { id: 'fc-a5-bp', sizeGroup: 'A5_UNESCO', label: 'A5 / Unesco', paper: 'BP 57 - BP 72', price: 550 },
  { id: 'fc-a5-hvs', sizeGroup: 'A5_UNESCO', label: 'A5 / Unesco', paper: 'Hvs 70 - Hvs 80', price: 520 },
  { id: 'fc-b5-bp', sizeGroup: 'B5_A4', label: 'B5 / A4', paper: 'BP 57 - BP 72', price: 1100 },
  { id: 'fc-b5-hvs', sizeGroup: 'B5_A4', label: 'B5 / A4', paper: 'Hvs 70 - Hvs 80', price: 1050 },
]

export const HARDCOVER_FEES: Record<Exclude<BookSizeGroup, 'A6'>, number> = {
  A5: 25000,
  UNESCO: 35000,
  B5: 45000,
  A4: 45000,
}

export const BASE_PRICE = 150000
export const DISCOUNT_TIER_MIN_COPIES = 50
export const HARDCOVER_BW_DISCOUNT = 10
export const HARDCOVER_FC_DISCOUNT = 50

export function mapBookSizeToGroup(size: BookSizeGroup): BwPaperOption['sizeGroup'] {
  if (size === 'A6') return 'A6'
  if (size === 'A5' || size === 'UNESCO') return 'A5_UNESCO'
  return 'B5_A4'
}

/**
 * Aturan kelipatan eksemplar Novella.id:
 * - 5..50 eks: kelipatan 5
 * - >50..1000 eks: kelipatan 10
 */
export function snapCopyStep(raw: number): number {
  const clamped = Math.max(5, Math.min(1000, Math.round(raw || 5)))
  if (clamped <= 50) {
    return Math.max(5, Math.round(clamped / 5) * 5)
  }
  return Math.min(1000, Math.round(clamped / 10) * 10)
}

export function stepCopyCount(current: number, direction: 'up' | 'down'): number {
  const snapped = snapCopyStep(current)
  if (direction === 'up') {
    if (snapped < 50) return Math.min(50, snapped + 5)
    return Math.min(1000, snapped + 10)
  }
  if (snapped > 50) return Math.max(50, snapped - 10)
  return Math.max(5, snapped - 5)
}

export interface QuoteInput {
  size: BookSizeGroup
  finishing: FinishingType
  bwPages: number
  bwPaperId: string
  fcPages: number
  fcPaperId: string
  quantity: number
  extraCost: number
}

export interface QuoteResult {
  bwTier: 'NORMAL' | 'DISCOUNT'
  bwRateEffective: number
  fcRateEffective: number
  bwSubtotalPerBook: number
  fcSubtotalPerBook: number
  finishingFeePerBook: number
  unitPrice: number
  rawPrintTotal: number
  printTotal: number
  minimumApplied: boolean
  grandTotal: number
  totalPages: number
  hardCoverSupported: boolean
}

export function calculatePrintQuote(input: QuoteInput): QuoteResult {
  const bwOption = BW_PAPER_OPTIONS.find((o) => o.id === input.bwPaperId)
  const fcOption = FC_PAPER_OPTIONS.find((o) => o.id === input.fcPaperId)

  const quantity = Math.max(0, Number(input.quantity) || 0)
  const bwTier: QuoteResult['bwTier'] =
    quantity >= DISCOUNT_TIER_MIN_COPIES ? 'DISCOUNT' : 'NORMAL'

  const hardCoverSupported = input.size !== 'A6'
  const applyHardCover = input.finishing === 'HARD_COVER' && hardCoverSupported

  const baseBw = bwOption
    ? bwTier === 'DISCOUNT'
      ? bwOption.discountPrice
      : bwOption.normalPrice
    : 0
  const baseFc = fcOption?.price ?? 0

  const bwRateEffective = applyHardCover ? Math.max(0, baseBw - HARDCOVER_BW_DISCOUNT) : baseBw
  const fcRateEffective = applyHardCover ? Math.max(0, baseFc - HARDCOVER_FC_DISCOUNT) : baseFc

  const bwPages = Math.max(0, Number(input.bwPages) || 0)
  const fcPages = Math.max(0, Number(input.fcPages) || 0)
  const extraCost = Math.max(0, Number(input.extraCost) || 0)

  const bwSubtotalPerBook = bwPages * bwRateEffective
  const fcSubtotalPerBook = fcPages * fcRateEffective
  const finishingFeePerBook =
    applyHardCover && input.size !== 'A6' ? HARDCOVER_FEES[input.size] : 0

  const unitPrice = bwSubtotalPerBook + fcSubtotalPerBook + finishingFeePerBook
  const rawPrintTotal = unitPrice * quantity
  const minimumApplied = rawPrintTotal > 0 && rawPrintTotal < BASE_PRICE
  const printTotal = rawPrintTotal > 0 ? Math.max(BASE_PRICE, rawPrintTotal) : 0
  const grandTotal = printTotal + extraCost

  return {
    bwTier,
    bwRateEffective,
    fcRateEffective,
    bwSubtotalPerBook,
    fcSubtotalPerBook,
    finishingFeePerBook,
    unitPrice,
    rawPrintTotal,
    printTotal,
    minimumApplied,
    grandTotal,
    totalPages: bwPages + fcPages,
    hardCoverSupported,
  }
}

export interface SavedQuote {
  id: string
  label: string
  createdAt: string
  input: QuoteInput
  unitPrice: number
  grandTotal: number
}

export function buildWhatsAppQuote(
  input: QuoteInput,
  quote: QuoteResult,
  clientLabel?: string,
): string {
  const bwOpt = BW_PAPER_OPTIONS.find((o) => o.id === input.bwPaperId)
  const fcOpt = FC_PAPER_OPTIONS.find((o) => o.id === input.fcPaperId)
  const fmt = (n: number) => `Rp ${Math.round(n).toLocaleString('id-ID')}`

  const greeting = clientLabel?.trim()
    ? `Halo Kak *${clientLabel.trim()}*,`
    : 'Halo Kak,'

  const lines: string[] = [
    greeting,
    'Berikut estimasi biaya cetak buku dari *Penerbit Novella* ya:',
    '',
    `• Ukuran: *${input.size === 'UNESCO' ? 'Unesco' : input.size}*`,
    `• Finishing: *${
      input.finishing === 'HARD_COVER' && quote.hardCoverSupported
        ? 'Hard Cover (Cover + Laminasi + Binding + Shrink + Pita)'
        : 'Soft Cover (Ivory 230/260 gr, Lem Binding, Bookmark, Wrapping & Packing)'
    }*`,
  ]

  if (input.bwPages > 0 && bwOpt) {
    lines.push(
      `• Isi Black & White: *${input.bwPages} hal* (${bwOpt.paper} · ${fmt(quote.bwRateEffective)}/hal)`,
    )
  }
  if (input.fcPages > 0 && fcOpt) {
    lines.push(
      `• Isi Full Color: *${input.fcPages} hal* (${fcOpt.paper} · ${fmt(quote.fcRateEffective)}/hal)`,
    )
  }

  lines.push(`• Jumlah Cetak: *${input.quantity} eks*`)
  lines.push(`• Harga Satuan: *${fmt(quote.unitPrice)} / buku*`)
  if (input.extraCost > 0) {
    lines.push(`• Biaya Tambahan: *${fmt(input.extraCost)}*`)
  }
  lines.push('')
  lines.push(`*Total Estimasi: ${fmt(quote.grandTotal)}*`)
  if (quote.minimumApplied) {
    lines.push(`_(Sudah termasuk ketentuan minimum order ${fmt(BASE_PRICE)} ya Kak)_`)
  }
  lines.push('')
  lines.push('Kalau ada yang ingin disesuaikan atau mau langsung lanjut proses, kabari aja ya Kak!')

  return lines.join('\n')
}

