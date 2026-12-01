import { Calendar, Gift, Layers, Palette, Receipt, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { formatDateId, formatRupiah, getStatusMeta } from '../lib/format'
import type { OrderRecord } from '../types/novella'
import { MerchandiseTab } from './drawer/MerchandiseTab'
import { PaymentTab } from './drawer/PaymentTab'
import { RequestTab } from './drawer/RequestTab'
import { RevisiTab } from './drawer/RevisiTab'
import { SpekTab } from './drawer/SpekTab'

interface OrderDetailDrawerProps {
  order: OrderRecord | null
  onClose: () => void
  onUpdated: (updated: OrderRecord) => void
  onDeleted: (id: string) => void
}

type TabKey = 'spek' | 'request' | 'revisi' | 'merchandise' | 'pembayaran'

export function OrderDetailDrawer({
  order,
  onClose,
  onUpdated,
  onDeleted,
}: OrderDetailDrawerProps) {
  const [activeTab, setActiveTab] = useState<TabKey>('spek')
  const [draft, setDraft] = useState<OrderRecord | null>(order)
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null)

  useEffect(() => {
    setDraft(order)
  }, [order])

  if (!order || !draft) return null

  const statusMeta = getStatusMeta(draft.statusPembayaran)

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-end bg-stone-950/40 backdrop-blur-[2px] sm:items-stretch">
      <div className="flex h-[92vh] w-full max-w-2xl flex-col rounded-t-2xl bg-white shadow-2xl sm:h-full sm:rounded-none">
        {/* Drag handle for mobile Bottom Sheet */}
        <div className="flex justify-center pt-2 sm:hidden">
          <div className="h-1 w-10 rounded-full bg-stone-300" />
        </div>

        {/* Header */}
        <div className="flex items-start justify-between border-b border-stone-200 px-5 py-4">
          <div className="min-w-0 pr-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-stone-100 px-2 py-0.5 font-mono text-xs font-semibold text-stone-600">
                #{draft.noUrut}
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusMeta.badgeClass}`}
              >
                {statusMeta.label}
              </span>
              <span className="text-xs text-stone-500">
                Masuk: {formatDateId(draft.tanggalMasuk)}
              </span>
            </div>
            <h2 className="mt-1.5 truncate text-lg font-bold text-stone-900">{draft.judul}</h2>
            <p className="text-xs text-stone-500">
              Penulis: <span className="font-medium text-stone-700">{draft.namaPenulis}</span> ·
              Pembawa: <span className="font-medium text-stone-700">{draft.pembawaNaskah}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-900"
            aria-label="Tutup panel"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Billing Summary Strip */}
        <div className="grid grid-cols-3 divide-x divide-stone-200 border-b border-stone-200 bg-stone-50 px-5 py-3">
          <div className="pr-3">
            <div className="text-[11px] font-medium uppercase tracking-wider text-stone-500">
              Tagihan
            </div>
            <div className="font-mono text-sm font-bold text-stone-900 tabular-nums">
              {formatRupiah(draft.totalTagihanSementara)}
            </div>
          </div>
          <div className="px-3">
            <div className="text-[11px] font-medium uppercase tracking-wider text-stone-500">
              Terbayar
            </div>
            <div className="font-mono text-sm font-bold text-emerald-700 tabular-nums">
              {formatRupiah(draft.totalTerbayar)}
            </div>
          </div>
          <div className="pl-3">
            <div className="text-[11px] font-medium uppercase tracking-wider text-stone-500">
              Kekurangan
            </div>
            <div
              className={`font-mono text-sm font-bold tabular-nums ${
                draft.kekurangan > 0 ? 'text-rose-600' : 'text-emerald-700'
              }`}
            >
              {formatRupiah(draft.kekurangan)}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 overflow-x-auto border-b border-stone-200 px-4 pt-2">
          {(
            [
              { key: 'spek', label: 'Spek & Harga', icon: Layers },
              { key: 'request', label: `Request (${draft.requests.length})`, icon: Palette },
              { key: 'revisi', label: `Revisi (${draft.revisions.length})`, icon: Calendar },
              { key: 'merchandise', label: `Merch (${draft.merchandise.length})`, icon: Gift },
              { key: 'pembayaran', label: `Bayar & Bukti TF (${draft.payments.length})`, icon: Receipt },
            ] as const
          ).map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={`flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-semibold transition-colors ${
                activeTab === key
                  ? 'border-amber-600 text-amber-700'
                  : 'border-transparent text-stone-500 hover:text-stone-800'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {activeTab === 'spek' && (
            <SpekTab
              draft={draft}
              onChange={setDraft}
              onUpdated={onUpdated}
              onDeleted={onDeleted}
              onClose={onClose}
            />
          )}
          {activeTab === 'request' && <RequestTab draft={draft} onUpdated={onUpdated} />}
          {activeTab === 'revisi' && <RevisiTab draft={draft} onUpdated={onUpdated} />}
          {activeTab === 'merchandise' && <MerchandiseTab draft={draft} onUpdated={onUpdated} />}
          {activeTab === 'pembayaran' && (
            <PaymentTab draft={draft} onUpdated={onUpdated} onPreviewImage={setLightboxUrl} />
          )}
        </div>
      </div>

      {/* Lightbox Preview Bukti TF */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-60 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <img
            src={lightboxUrl}
            alt="Bukti Transfer"
            className="max-h-[90vh] max-w-full rounded-lg object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  )
}
