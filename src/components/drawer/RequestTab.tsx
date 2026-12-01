import { CheckCircle2, Circle, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { updateOrder } from '../../lib/api'
import type { OrderRecord, RequestCategory, RequestItem } from '../../types/novella'

interface RequestTabProps {
  draft: OrderRecord
  onUpdated: (updated: OrderRecord) => void
}

export function RequestTab({ draft, onUpdated }: RequestTabProps) {
  const [category, setCategory] = useState<RequestCategory>('COVER')
  const [desc, setDesc] = useState('')

  async function handleAdd() {
    if (!desc.trim()) return
    const sameCat = draft.requests.filter((r) => r.kategori === category)
    const nextItem: RequestItem = {
      id: `req-${crypto.randomUUID().slice(0, 8)}`,
      orderId: draft.id,
      kategori: category,
      urutan: sameCat.length + 1,
      deskripsi: desc.trim(),
      selesai: false,
    }
    const updated = await updateOrder(draft.id, {
      requests: [...draft.requests, nextItem],
    })
    setDesc('')
    onUpdated(updated)
  }

  async function handleToggle(reqId: string) {
    const next = draft.requests.map((r) => (r.id === reqId ? { ...r, selesai: !r.selesai } : r))
    onUpdated(await updateOrder(draft.id, { requests: next }))
  }

  async function handleDelete(reqId: string) {
    const next = draft.requests.filter((r) => r.id !== reqId)
    onUpdated(await updateOrder(draft.id, { requests: next }))
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 rounded-xl border border-stone-200 bg-stone-50 p-3 sm:flex-row">
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as RequestCategory)}
          className="rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-xs font-semibold"
        >
          <option value="COVER">Cover Request</option>
          <option value="LAYOUT">Layout Request</option>
        </select>
        <input
          type="text"
          placeholder="Tulis poin permintaan desain..."
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
          className="flex-1 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
        />
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex items-center justify-center gap-1 rounded-lg bg-amber-600 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-700"
        >
          <Plus className="h-4 w-4" />
          Tambah
        </button>
      </div>

      {(['COVER', 'LAYOUT'] as const).map((cat) => {
        const items = draft.requests.filter((r) => r.kategori === cat)
        return (
          <div key={cat} className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500">
              {cat === 'COVER' ? 'Cover Request' : 'Layout Request'} ({items.length})
            </h3>
            {items.length === 0 ? (
              <p className="rounded-lg border border-dashed border-stone-200 p-3 text-xs text-stone-400">
                Belum ada poin {cat.toLowerCase()} request.
              </p>
            ) : (
              <div className="space-y-1.5">
                {items.map((item, idx) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-lg border border-stone-200 bg-white px-3 py-2"
                  >
                    <button
                      type="button"
                      onClick={() => handleToggle(item.id)}
                      className="flex flex-1 items-center gap-2.5 text-left"
                    >
                      {item.selesai ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      ) : (
                        <Circle className="h-4 w-4 shrink-0 text-stone-300" />
                      )}
                      <span
                        className={`text-sm ${
                          item.selesai ? 'text-stone-400 line-through' : 'text-stone-800'
                        }`}
                      >
                        <span className="mr-1 font-mono text-xs text-stone-400">{idx + 1}.</span>
                        {item.deskripsi}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="p-1 text-stone-400 hover:text-rose-600"
                      aria-label="Hapus request"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
