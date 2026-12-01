import { Save, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { deleteOrder, updateOrder } from '../../lib/api'
import type { OrderRecord } from '../../types/novella'

interface SpekTabProps {
  draft: OrderRecord
  onChange: (next: OrderRecord) => void
  onUpdated: (updated: OrderRecord) => void
  onDeleted: (id: string) => void
  onClose: () => void
}

export function SpekTab({ draft, onChange, onUpdated, onDeleted, onClose }: SpekTabProps) {
  const [saving, setSaving] = useState(false)

  async function handleSaveSpek() {
    setSaving(true)
    try {
      const updated = await updateOrder(draft.id, {
        pembawaNaskah: draft.pembawaNaskah,
        namaPenulis: draft.namaPenulis,
        judul: draft.judul,
        jumlahHalaman: Number(draft.jumlahHalaman),
        ukuran: draft.ukuran,
        jumlahCetak: Number(draft.jumlahCetak),
        cetakDummyQty: Number(draft.cetakDummyQty),
        sertifikatKet: draft.sertifikatKet,
        lainLain: draft.lainLain,
        totalTagihanSementara: Number(draft.totalTagihanSementara),
        tanggalMasuk: draft.tanggalMasuk,
      })
      onUpdated(updated)
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteOrder() {
    if (!window.confirm(`Hapus data naskah "${draft.judul}"?`)) return
    await deleteOrder(draft.id)
    onDeleted(draft.id)
    onClose()
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="text-xs font-medium text-stone-600">Judul Buku</span>
          <input
            type="text"
            value={draft.judul}
            onChange={(e) => onChange({ ...draft, judul: e.target.value })}
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
          />
        </label>
        <label className="block">
          <span className="text-xs font-medium text-stone-600">Nama Penulis</span>
          <input
            type="text"
            value={draft.namaPenulis}
            onChange={(e) => onChange({ ...draft, namaPenulis: e.target.value })}
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
          />
        </label>
        <label className="block">
          <span className="text-xs font-medium text-stone-600">Pembawa Naskah</span>
          <input
            type="text"
            value={draft.pembawaNaskah}
            onChange={(e) => onChange({ ...draft, pembawaNaskah: e.target.value })}
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
          />
        </label>
        <label className="block">
          <span className="text-xs font-medium text-stone-600">Tanggal Masuk</span>
          <input
            type="date"
            value={draft.tanggalMasuk}
            onChange={(e) => onChange({ ...draft, tanggalMasuk: e.target.value })}
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
          />
        </label>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <label className="block">
          <span className="text-xs font-medium text-stone-600">Jml Halaman</span>
          <input
            type="number"
            value={draft.jumlahHalaman}
            onChange={(e) => onChange({ ...draft, jumlahHalaman: Number(e.target.value) })}
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 font-mono text-sm focus:border-amber-500 focus:outline-none"
          />
        </label>
        <label className="block">
          <span className="text-xs font-medium text-stone-600">Ukuran</span>
          <select
            value={draft.ukuran}
            onChange={(e) => onChange({ ...draft, ukuran: e.target.value })}
            className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
          >
            <option value="A5">A5 (14.8 x 21 cm)</option>
            <option value="UNESCO">UNESCO (15.5 x 23 cm)</option>
            <option value="B5">B5 (17.6 x 25 cm)</option>
            <option value="A4">A4 (21 x 29.7 cm)</option>
            <option value="Custom">Custom</option>
          </select>
        </label>
        <label className="block">
          <span className="text-xs font-medium text-stone-600">Jumlah Cetak</span>
          <input
            type="number"
            value={draft.jumlahCetak}
            onChange={(e) => onChange({ ...draft, jumlahCetak: Number(e.target.value) })}
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 font-mono text-sm focus:border-amber-500 focus:outline-none"
          />
        </label>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="block">
          <span className="text-xs font-medium text-stone-600">Cetak Dummy (pcs)</span>
          <input
            type="number"
            value={draft.cetakDummyQty}
            onChange={(e) => onChange({ ...draft, cetakDummyQty: Number(e.target.value) })}
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 font-mono text-sm focus:border-amber-500 focus:outline-none"
          />
        </label>
        <label className="block">
          <span className="text-xs font-medium text-stone-600">Sertifikat</span>
          <input
            type="text"
            placeholder="cth: 5 penulis"
            value={draft.sertifikatKet}
            onChange={(e) => onChange({ ...draft, sertifikatKet: e.target.value })}
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
          />
        </label>
        <label className="block">
          <span className="text-xs font-medium text-stone-600">Total Tagihan Sementara (Rp)</span>
          <input
            type="number"
            value={draft.totalTagihanSementara}
            onChange={(e) => onChange({ ...draft, totalTagihanSementara: Number(e.target.value) })}
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 font-mono text-sm font-semibold focus:border-amber-500 focus:outline-none"
          />
        </label>
      </div>

      <label className="block">
        <span className="text-xs font-medium text-stone-600">Lain-lain / Catatan</span>
        <textarea
          rows={2}
          value={draft.lainLain}
          onChange={(e) => onChange({ ...draft, lainLain: e.target.value })}
          className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
        />
      </label>

      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          onClick={handleDeleteOrder}
          className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Hapus
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={handleSaveSpek}
          className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
        >
          <Save className="h-3.5 w-3.5" />
          {saving ? 'Menyimpan...' : 'Simpan'}
        </button>
      </div>
    </div>
  )
}
