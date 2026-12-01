import { Bookmark, Check, Copy, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { formatRupiah } from '../lib/format'
import { buildWhatsAppQuote, calculatePrintQuote, type SavedQuote } from '../lib/pricing'

interface SavedQuotesBarProps {
  quotes: SavedQuote[]
  onLoad: (quote: SavedQuote) => void
  onDelete: (id: string) => void
}

export function SavedQuotesBar({ quotes, onLoad, onDelete }: SavedQuotesBarProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null)

  if (quotes.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center p-10 text-center">
        <Bookmark className="mb-2 h-8 w-8 text-stone-300" />
        <div className="text-sm font-semibold text-stone-700">Belum ada kalkulasi tersimpan</div>
        <p className="mt-1 text-xs text-stone-400">
          Klik tombol &ldquo;Simpan Hitungan&rdquo; di tab Kalkulator untuk menyimpan penawaran.
        </p>
      </div>
    )
  }

  async function handleCopy(item: SavedQuote) {
    try {
      const q = calculatePrintQuote(item.input)
      const text = buildWhatsAppQuote(item.input, q, item.label)
      await navigator.clipboard.writeText(text)
      setCopiedId(item.id)
      setTimeout(() => setCopiedId(null), 1500)
    } catch {
      // ignore clipboard error
    }
  }

  return (
    <div className="flex-1 overflow-y-auto divide-y divide-stone-100">
      {quotes.map((item) => (
        <div
          key={item.id}
          className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 hover:bg-stone-50"
        >
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-bold text-stone-900">{item.label}</div>
            <div className="mt-0.5 text-xs text-stone-500">
              {item.input.size === 'UNESCO' ? 'Unesco' : item.input.size} ·{' '}
              {item.input.finishing === 'HARD_COVER' ? 'Hard Cover' : 'Soft Cover'} ·{' '}
              {item.input.bwPages + item.input.fcPages} hal ·{' '}
              <span className="font-mono font-semibold text-stone-700">
                {item.input.quantity} eks
              </span>
            </div>
          </div>

          <div className="text-right">
            <div className="font-mono text-sm font-bold text-amber-700 tabular-nums">
              {formatRupiah(item.grandTotal)}
            </div>
            <div className="font-mono text-[11px] text-stone-400 tabular-nums">
              {formatRupiah(item.unitPrice)} / buku
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleCopy(item)}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 text-xs font-medium text-stone-700 hover:bg-stone-100"
              title="Salin penawaran WA"
            >
              {copiedId === item.id ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>WA</span>
            </button>
            <button
              type="button"
              onClick={() => onLoad(item)}
              className="h-8 rounded-lg bg-stone-900 px-3 text-xs font-semibold text-white hover:bg-stone-800"
            >
              Muat
            </button>
            <button
              type="button"
              onClick={() => onDelete(item.id)}
              className="rounded-lg p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600"
              aria-label="Hapus hitungan tersimpan"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}
