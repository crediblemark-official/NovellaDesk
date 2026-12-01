import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { updateOrder } from '../../lib/api'
import { formatDateId } from '../../lib/format'
import type { OrderRecord, RequestCategory, RevisionItem } from '../../types/novella'

interface RevisiTabProps {
  draft: OrderRecord
  onUpdated: (updated: OrderRecord) => void
}

export function RevisiTab({ draft, onUpdated }: RevisiTabProps) {
  const [category, setCategory] = useState<RequestCategory>('LAYOUT')
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [note, setNote] = useState('')

  async function handleAdd() {
    const sameCat = draft.revisions.filter((r) => r.kategori === category)
    const nextRev: RevisionItem = {
      id: `rev-${crypto.randomUUID().slice(0, 8)}`,
      orderId: draft.id,
      kategori: category,
      revisiKe: sameCat.length + 1,
      tanggalRevisi: date,
      catatan: note.trim(),
    }
    const updated = await updateOrder(draft.id, {
      revisions: [...draft.revisions, nextRev],
    })
    setNote('')
    onUpdated(updated)
  }

  async function handleDelete(revId: string) {
    const updated = await updateOrder(draft.id, {
      revisions: draft.revisions.filter((r) => r.id !== revId),
    })
    onUpdated(updated)
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-2 rounded-xl border border-stone-200 bg-stone-50 p-3 sm:grid-cols-4">
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as RequestCategory)}
          className="rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-xs font-semibold"
        >
          <option value="LAYOUT">Revisi Layout</option>
          <option value="COVER">Revisi Cover</option>
        </select>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-xs"
        />
        <input
          type="text"
          placeholder="Catatan revisi..."
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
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

      {(['LAYOUT', 'COVER'] as const).map((cat) => {
        const items = draft.revisions.filter((r) => r.kategori === cat)
        return (
          <div key={cat} className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500">
              Riwayat Revisi {cat === 'LAYOUT' ? 'Layout' : 'Cover'} ({items.length})
            </h3>
            {items.length === 0 ? (
              <p className="rounded-lg border border-dashed border-stone-200 p-3 text-xs text-stone-400">
                Belum ada catatan revisi {cat.toLowerCase()}.
              </p>
            ) : (
              <div className="space-y-1.5">
                {items.map((rev) => (
                  <div
                    key={rev.id}
                    className="flex items-center justify-between rounded-lg border border-stone-200 bg-white px-3 py-2"
                  >
                    <div>
                      <span className="mr-2 rounded bg-stone-100 px-1.5 py-0.5 text-xs font-semibold text-stone-700">
                        Revisi {rev.revisiKe}
                      </span>
                      <span className="text-xs font-medium text-amber-700">
                        {formatDateId(rev.tanggalRevisi)}
                      </span>
                      {rev.catatan && <p className="mt-0.5 text-xs text-stone-600">{rev.catatan}</p>}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete(rev.id)}
                      className="p-1 text-stone-400 hover:text-rose-600"
                      aria-label="Hapus revisi"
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
