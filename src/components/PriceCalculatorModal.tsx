import {
  ArrowRight,
  BookmarkPlus,
  Calculator,
  Check,
  Copy,
  MessageCircle,
  Minus,
  Plus,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { formatRupiah } from '../lib/format'
import {
  BASE_PRICE,
  BW_PAPER_OPTIONS,
  FC_PAPER_OPTIONS,
  buildWhatsAppQuote,
  calculatePrintQuote,
  mapBookSizeToGroup,
  snapCopyStep,
  stepCopyCount,
  type BookSizeGroup,
  type FinishingType,
  type SavedQuote,
} from '../lib/pricing'
import { SavedQuotesBar } from './SavedQuotesBar'

const STORAGE_KEY = 'novella_saved_quotes_v1'

export interface CalculatorPrefill {
  ukuran: string
  jumlahHalaman: number
  jumlahCetak: number
  totalTagihanSementara: number
  lainLain: string
}

interface PriceCalculatorModalProps {
  open: boolean
  onClose: () => void
  onApplyToOrder: (prefill: CalculatorPrefill) => void
}

export function PriceCalculatorModal({
  open,
  onClose,
  onApplyToOrder,
}: PriceCalculatorModalProps) {
  const [clientLabel, setClientLabel] = useState('')
  const [size, setSize] = useState<BookSizeGroup>('A5')
  const [finishing, setFinishing] = useState<FinishingType>('SOFT_COVER')
  const [bwPages, setBwPages] = useState(100)
  const [bwPaperId, setBwPaperId] = useState('bw-a5-57')
  const [fcPages, setFcPages] = useState(0)
  const [fcPaperId, setFcPaperId] = useState('fc-a5-bp')
  const [quantity, setQuantity] = useState(50)
  const [extraCost, setExtraCost] = useState(0)

  const [savedQuotes, setSavedQuotes] = useState<SavedQuote[]>([])
  const [activeTab, setActiveTab] = useState<'calc' | 'saved'>('calc')
  const [copiedWa, setCopiedWa] = useState(false)
  const [savedToast, setSavedToast] = useState(false)

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) setSavedQuotes(JSON.parse(raw) as SavedQuote[])
    } catch {
      setSavedQuotes([])
    }
  }, [])

  function persistQuotes(next: SavedQuote[]) {
    setSavedQuotes(next)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // ignore quota error
    }
  }

  const sizeGroup = mapBookSizeToGroup(size)
  const bwOptions = useMemo(
    () => BW_PAPER_OPTIONS.filter((o) => o.sizeGroup === sizeGroup),
    [sizeGroup],
  )
  const fcOptions = useMemo(
    () => FC_PAPER_OPTIONS.filter((o) => o.sizeGroup === sizeGroup),
    [sizeGroup],
  )

  const currentInput = useMemo(
    () => ({
      size,
      finishing,
      bwPages,
      bwPaperId,
      fcPages,
      fcPaperId,
      quantity,
      extraCost,
    }),
    [size, finishing, bwPages, bwPaperId, fcPages, fcPaperId, quantity, extraCost],
  )

  const quote = useMemo(() => calculatePrintQuote(currentInput), [currentInput])
  const waText = useMemo(
    () => buildWhatsAppQuote(currentInput, quote, clientLabel),
    [currentInput, quote, clientLabel],
  )

  if (!open) return null

  function handleSizeChange(nextSize: BookSizeGroup) {
    setSize(nextSize)
    const nextGroup = mapBookSizeToGroup(nextSize)
    const firstBw = BW_PAPER_OPTIONS.find((o) => o.sizeGroup === nextGroup)
    const firstFc = FC_PAPER_OPTIONS.find((o) => o.sizeGroup === nextGroup)
    if (firstBw) setBwPaperId(firstBw.id)
    if (firstFc) setFcPaperId(firstFc.id)
    if (nextSize === 'A6' && finishing === 'HARD_COVER') {
      setFinishing('SOFT_COVER')
    }
  }

  function handleSaveQuote() {
    const label =
      clientLabel.trim() ||
      `${size === 'UNESCO' ? 'Unesco' : size} · ${quote.totalPages} hal · ${quantity} eks`
    const entry: SavedQuote = {
      id: `q-${crypto.randomUUID().slice(0, 8)}`,
      label,
      createdAt: new Date().toISOString(),
      input: currentInput,
      unitPrice: quote.unitPrice,
      grandTotal: quote.grandTotal,
    }
    persistQuotes([entry, ...savedQuotes].slice(0, 20))
    setSavedToast(true)
    setTimeout(() => setSavedToast(false), 1800)
  }

  function handleLoadQuote(item: SavedQuote) {
    setClientLabel(item.label)
    setSize(item.input.size)
    setFinishing(item.input.finishing)
    setBwPages(item.input.bwPages)
    setBwPaperId(item.input.bwPaperId)
    setFcPages(item.input.fcPages)
    setFcPaperId(item.input.fcPaperId)
    setQuantity(item.input.quantity)
    setExtraCost(item.input.extraCost)
    setActiveTab('calc')
  }

  async function handleCopyWa() {
    try {
      await navigator.clipboard.writeText(waText)
      setCopiedWa(true)
      setTimeout(() => setCopiedWa(false), 1800)
    } catch {
      // ignore clipboard error
    }
  }

  function handleOpenWa() {
    const url = `https://wa.me/?text=${encodeURIComponent(waText)}`
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  function handleApply() {
    const bwOpt = BW_PAPER_OPTIONS.find((o) => o.id === bwPaperId)
    const fcOpt = FC_PAPER_OPTIONS.find((o) => o.id === fcPaperId)
    const notes = [
      finishing === 'HARD_COVER' ? 'Hard Cover' : 'Soft Cover',
      bwPages > 0 && bwOpt ? `BW ${bwPages} hal (${bwOpt.paper})` : '',
      fcPages > 0 && fcOpt ? `FC ${fcPages} hal (${fcOpt.paper})` : '',
    ]
      .filter(Boolean)
      .join(' · ')

    onApplyToOrder({
      ukuran: size === 'UNESCO' ? 'UNESCO' : size,
      jumlahHalaman: quote.totalPages,
      jumlahCetak: quantity,
      totalTagihanSementara: quote.grandTotal,
      lainLain: notes,
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/40 p-3 backdrop-blur-[2px] sm:p-5">
      <div className="flex min-h-[78vh] max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Header + Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 px-5 py-3">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <Calculator className="h-4 w-4 text-amber-600" />
              <h2 className="text-sm font-bold text-stone-900">Kalkulator Harga</h2>
            </div>

            <div className="inline-flex rounded-lg border border-stone-200 bg-stone-100 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setActiveTab('calc')}
                className={`rounded-md px-3 py-1 font-semibold transition-colors ${
                  activeTab === 'calc'
                    ? 'bg-white text-stone-900 shadow-2xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                Kalkulator
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('saved')}
                className={`rounded-md px-3 py-1 font-semibold transition-colors ${
                  activeTab === 'saved'
                    ? 'bg-white text-stone-900 shadow-2xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                Tersimpan ({savedQuotes.length})
              </button>
            </div>

            <span
              className={`hidden rounded-full px-2 py-0.5 text-[10px] font-bold sm:inline-block ${
                quote.bwTier === 'DISCOUNT'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {quote.bwTier === 'DISCOUNT' ? 'Diskon (≥50 eks)' : 'Normal (5–45 eks)'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-stone-500 hover:bg-stone-100"
            aria-label="Tutup kalkulator"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        {activeTab === 'saved' ? (
          <SavedQuotesBar
            quotes={savedQuotes}
            onLoad={handleLoadQuote}
            onDelete={(id) => persistQuotes(savedQuotes.filter((q) => q.id !== id))}
          />
        ) : (
        <div className="grid flex-1 grid-cols-1 divide-y divide-stone-200 overflow-y-auto md:grid-cols-5 md:divide-x md:divide-y-0">
          {/* Kiri: Parameter */}
          <div className="divide-y divide-stone-100 md:col-span-3">
            {/* Nama Klien / Judul */}
            <div className="px-5 py-3">
              <label className="block">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                  Nama Klien / Judul Buku (Opsional)
                </span>
                <input
                  type="text"
                  placeholder="cth: Pak Johan — Manajemen SWOT"
                  value={clientLabel}
                  onChange={(e) => setClientLabel(e.target.value)}
                  className="mt-1 h-8 w-full rounded-lg border border-stone-200 bg-stone-50/70 px-3 text-xs focus:border-amber-500 focus:bg-white focus:outline-none"
                />
              </label>
            </div>

            {/* Ukuran & Finishing */}
            <div className="grid grid-cols-2 gap-3 px-5 py-3">
              <label className="block">
                <span className="text-xs font-medium text-stone-600">Ukuran Buku</span>
                <select
                  value={size}
                  onChange={(e) => handleSizeChange(e.target.value as BookSizeGroup)}
                  className="mt-1 h-9 w-full rounded-lg border border-stone-300 bg-white px-2.5 text-xs font-semibold focus:border-amber-500 focus:outline-none"
                >
                  <option value="A6">A6</option>
                  <option value="A5">A5</option>
                  <option value="UNESCO">Unesco</option>
                  <option value="B5">B5</option>
                  <option value="A4">A4</option>
                </select>
              </label>

              <div>
                <span className="text-xs font-medium text-stone-600">Finishing</span>
                <div className="mt-1 grid h-9 grid-cols-2 rounded-lg border border-stone-300 bg-stone-50 p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setFinishing('SOFT_COVER')}
                    className={`rounded-md font-semibold transition-colors ${
                      finishing === 'SOFT_COVER'
                        ? 'bg-stone-900 text-white'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    Soft Cover
                  </button>
                  <button
                    type="button"
                    disabled={!quote.hardCoverSupported}
                    onClick={() => setFinishing('HARD_COVER')}
                    className={`rounded-md font-semibold transition-colors disabled:opacity-40 ${
                      finishing === 'HARD_COVER'
                        ? 'bg-amber-600 text-white'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    Hard Cover
                  </button>
                </div>
              </div>
            </div>

            {/* Black & White */}
            <div className="px-5 py-3">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-semibold text-stone-700">
                  Halaman Black &amp; White (BW)
                </span>
                <span className="font-mono text-xs font-semibold text-stone-700">
                  {formatRupiah(quote.bwRateEffective)}/hal
                  {finishing === 'HARD_COVER' && quote.hardCoverSupported && (
                    <span className="ml-1 text-[10px] text-emerald-700">(-Rp10)</span>
                  )}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  min={0}
                  value={bwPages}
                  onChange={(e) => setBwPages(Number(e.target.value))}
                  className="h-9 rounded-lg border border-stone-300 px-2.5 font-mono text-xs focus:border-amber-500 focus:outline-none"
                />
                <select
                  value={bwPaperId}
                  onChange={(e) => setBwPaperId(e.target.value)}
                  className="col-span-2 h-9 rounded-lg border border-stone-300 bg-white px-2.5 text-xs focus:border-amber-500 focus:outline-none"
                >
                  {bwOptions.map((o) => {
                    const tierPrice = quote.bwTier === 'DISCOUNT' ? o.discountPrice : o.normalPrice
                    return (
                      <option key={o.id} value={o.id}>
                        {o.paper} (Rp{tierPrice})
                      </option>
                    )
                  })}
                </select>
              </div>
            </div>

            {/* Full Color */}
            <div className="px-5 py-3">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-semibold text-stone-700">
                  Halaman Full Color (FC)
                </span>
                <span className="font-mono text-xs font-semibold text-indigo-700">
                  {formatRupiah(quote.fcRateEffective)}/hal
                  {finishing === 'HARD_COVER' && quote.hardCoverSupported && (
                    <span className="ml-1 text-[10px] text-emerald-700">(-Rp50)</span>
                  )}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  min={0}
                  value={fcPages}
                  onChange={(e) => setFcPages(Number(e.target.value))}
                  className="h-9 rounded-lg border border-stone-300 px-2.5 font-mono text-xs focus:border-amber-500 focus:outline-none"
                />
                <select
                  value={fcPaperId}
                  onChange={(e) => setFcPaperId(e.target.value)}
                  className="col-span-2 h-9 rounded-lg border border-stone-300 bg-white px-2.5 text-xs focus:border-amber-500 focus:outline-none"
                >
                  {fcOptions.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.paper} (Rp{o.price})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Qty & Tambahan */}
            <div className="grid grid-cols-2 gap-3 px-5 py-3">
              <div>
                <span className="text-xs font-medium text-stone-600">Jumlah Cetak (eks)</span>
                <div className="mt-1 flex h-9 items-center overflow-hidden rounded-lg border border-stone-300 bg-white">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => stepCopyCount(q, 'down'))}
                    className="flex h-full w-9 items-center justify-center border-r border-stone-200 text-stone-600 hover:bg-stone-100"
                    aria-label="Kurangi eksemplar"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <input
                    type="number"
                    min={5}
                    max={1000}
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    onBlur={(e) => setQuantity(snapCopyStep(Number(e.target.value)))}
                    className="h-full w-full text-center font-mono text-xs font-semibold focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => stepCopyCount(q, 'up'))}
                    className="flex h-full w-9 items-center justify-center border-l border-stone-200 text-stone-600 hover:bg-stone-100"
                    aria-label="Tambah eksemplar"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="mt-1 text-[10px] text-stone-400">
                  5–50 kelipatan 5 · &gt;50 kelipatan 10
                </p>
              </div>

              <label className="block">
                <span className="text-xs font-medium text-stone-600">Biaya Tambahan (Rp)</span>
                <input
                  type="number"
                  min={0}
                  placeholder="0"
                  value={extraCost || ''}
                  onChange={(e) => setExtraCost(Number(e.target.value))}
                  className="mt-1 h-9 w-full rounded-lg border border-stone-300 px-3 font-mono text-xs focus:border-amber-500 focus:outline-none"
                />
              </label>
            </div>
          </div>

          {/* Kanan: Ringkasan + WA + Simpan + Pakai */}
          <div className="flex flex-col justify-between bg-stone-50 p-5 md:col-span-2">
            <div className="space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                Rincian Estimasi
              </div>

              <div className="space-y-1.5 border-b border-stone-200 pb-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-stone-600">Total Halaman</span>
                  <span className="font-mono font-semibold">{quote.totalPages} hal</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-600">Isi BW / buku</span>
                  <span className="font-mono">{formatRupiah(quote.bwSubtotalPerBook)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-600">Isi FC / buku</span>
                  <span className="font-mono">{formatRupiah(quote.fcSubtotalPerBook)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-600">
                    {finishing === 'HARD_COVER' ? 'Hard Cover' : 'Soft Cover'}
                  </span>
                  <span className="font-mono">{formatRupiah(quote.finishingFeePerBook)}</span>
                </div>
              </div>

              <div className="space-y-1 border-b border-stone-200 pb-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-medium text-stone-600">Harga / Buku</span>
                  <span className="font-mono text-sm font-bold text-stone-900 tabular-nums">
                    {formatRupiah(quote.unitPrice)}
                  </span>
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-medium text-stone-600">
                    Cetak ({quantity} eks)
                  </span>
                  <span className="font-mono text-xs font-semibold text-stone-700 tabular-nums">
                    {formatRupiah(quote.printTotal)}
                  </span>
                </div>
                {quote.minimumApplied && (
                  <div className="text-[10px] font-medium text-amber-700">
                    Minimum order {formatRupiah(BASE_PRICE)}
                  </div>
                )}
              </div>

              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-700">
                  Total Estimasi
                </div>
                <div className="mt-0.5 font-mono text-2xl font-bold text-stone-900 tabular-nums">
                  {formatRupiah(quote.grandTotal)}
                </div>
              </div>
            </div>

            {/* Aksi: WA Penawaran + Simpan Hitungan + Buat Naskah */}
            <div className="mt-4 space-y-2">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={handleCopyWa}
                  className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-stone-300 bg-white px-2 text-[11px] font-semibold text-stone-700 hover:bg-stone-100"
                >
                  {copiedWa ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      <span>Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Salin WA</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleOpenWa}
                  className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>Kirim WA</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleSaveQuote}
                className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 text-xs font-semibold text-stone-700 hover:bg-stone-100"
              >
                {savedToast ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    <span>Hitungan Disimpan</span>
                  </>
                ) : (
                  <>
                    <BookmarkPlus className="h-3.5 w-3.5 text-amber-600" />
                    <span>Simpan Hitungan</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleApply}
                className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-amber-600 px-3 text-xs font-semibold text-white hover:bg-amber-700"
              >
                <span>Buat Catatan</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
        )}
      </div>
    </div>
  )
}
