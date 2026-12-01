import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { updateOrder } from '../../lib/api'
import type { MerchandiseItem, OrderRecord } from '../../types/novella'

interface MerchandiseTabProps {
  draft: OrderRecord
  onUpdated: (updated: OrderRecord) => void
}

export function MerchandiseTab({ draft, onUpdated }: MerchandiseTabProps) {
  const [name, setName] = useState('')
  const [qty, setQty] = useState(1)
  const [unit, setUnit] = useState('pcs')

  async function handleAdd() {
    if (!name.trim()) return
    const nextMerch: MerchandiseItem = {
      id: `mer-${crypto.randomUUID().slice(0, 8)}`,
      orderId: draft.id,
      namaItem: name.trim(),
      jumlah: Number(qty) || 1,
      satuan: unit.trim() || 'pcs',
      hargaSatuan: 0,
    }
    const updated = await updateOrder(draft.id, {
      merchandise: [...draft.merchandise, nextMerch],
    })
    setName('')
    setQty(1)
    onUpdated(updated)
  }

  async function handleDelete(merchId: string) {
    const updated = await updateOrder(draft.id, {
      merchandise: draft.merchandise.filter((m) => m.id !== merchId),
    })
    onUpdated(updated)
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-2 rounded-xl border border-stone-200 bg-stone-50 p-3 sm:grid-cols-4">
        <input
          type="text"
          placeholder="Nama item (cth: Tumbler)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm focus:border-amber-500 focus:outline-none sm:col-span-2"
        />
        <div className="flex gap-1.5">
          <input
            type="number"
            min={1}
            value={qty}
            onChange={(e) => setQty(Number(e.target.value))}
            className="w-20 rounded-lg border border-stone-300 bg-white px-2.5 py-2 font-mono text-sm"
          />
          <input
            type="text"
            placeholder="pcs"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-sm"
          />
        </div>
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex items-center justify-center gap-1 rounded-lg bg-amber-600 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-700"
        >
          <Plus className="h-4 w-4" />
          Tambah
        </button>
      </div>

      {draft.merchandise.length === 0 ? (
        <p className="rounded-lg border border-dashed border-stone-200 p-4 text-center text-xs text-stone-400">
          Belum ada item merchandise untuk naskah ini.
        </p>
      ) : (
        <div className="divide-y divide-stone-100 rounded-xl border border-stone-200">
          {draft.merchandise.map((m) => (
            <div key={m.id} className="flex items-center justify-between px-3.5 py-2.5">
              <div>
                <span className="text-sm font-medium text-stone-800">{m.namaItem}</span>
                <span className="ml-2 rounded bg-stone-100 px-2 py-0.5 font-mono text-xs text-stone-600">
                  {m.jumlah} {m.satuan}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(m.id)}
                className="p-1 text-stone-400 hover:text-rose-600"
                aria-label="Hapus merchandise"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
