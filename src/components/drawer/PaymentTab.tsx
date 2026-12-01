import { ImagePlus, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { addPayment, deletePayment, uploadProofFiles } from '../../lib/api'
import { apiUrl, formatDateId, formatRupiah } from '../../lib/format'
import type { OrderRecord, PaymentProof, PaymentType } from '../../types/novella'

interface PaymentTabProps {
  draft: OrderRecord
  onUpdated: (updated: OrderRecord) => void
  onPreviewImage: (url: string) => void
}

export function PaymentTab({ draft, onUpdated, onPreviewImage }: PaymentTabProps) {
  const [payType, setPayType] = useState<PaymentType>('DP')
  const [payNominal, setPayNominal] = useState('')
  const [payDate, setPayDate] = useState(new Date().toISOString().slice(0, 10))
  const [payNote, setPayNote] = useState('')
  const [payFiles, setPayFiles] = useState<File[]>([])
  const [uploadingPay, setUploadingPay] = useState(false)

  async function handleAddPayment() {
    if (!payNominal) return
    setUploadingPay(true)
    try {
      let uploadedProofs: PaymentProof[] = []
      if (payFiles.length > 0) {
        uploadedProofs = await uploadProofFiles(payFiles)
      }
      const updated = await addPayment(draft.id, {
        jenis: payType,
        nominal: Number(payNominal),
        tanggalBayar: payDate,
        catatan: payNote.trim(),
        proofs: uploadedProofs,
      })
      setPayNominal('')
      setPayNote('')
      setPayFiles([])
      onUpdated(updated)
    } finally {
      setUploadingPay(false)
    }
  }

  async function handleDeletePayment(paymentId: string) {
    onUpdated(await deletePayment(draft.id, paymentId))
  }

  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-xl border border-stone-200 bg-stone-50 p-3.5">
        <div className="text-xs font-bold uppercase tracking-wider text-stone-600">
          Catat Pembayaran Baru (DP / Cicilan / Pelunasan)
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <select
            value={payType}
            onChange={(e) => setPayType(e.target.value as PaymentType)}
            className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-semibold"
          >
            <option value="DP">DP (Uang Muka)</option>
            <option value="CICILAN">Cicilan / Termin</option>
            <option value="PELUNASAN">Pelunasan</option>
          </select>
          <input
            type="number"
            placeholder="Nominal (Rp)"
            value={payNominal}
            onChange={(e) => setPayNominal(e.target.value)}
            className="rounded-lg border border-stone-300 bg-white px-3 py-2 font-mono text-sm focus:border-amber-500 focus:outline-none"
          />
          <input
            type="date"
            value={payDate}
            onChange={(e) => setPayDate(e.target.value)}
            className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
          />
        </div>
        <input
          type="text"
          placeholder="Catatan (mis. Transfer BCA a.n. Johan)"
          value={payNote}
          onChange={(e) => setPayNote(e.target.value)}
          className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-700 hover:border-amber-500">
            <ImagePlus className="h-4 w-4 text-amber-600" />
            <span>
              {payFiles.length > 0
                ? `${payFiles.length} foto bukti TF dipilih`
                : 'Unggah Bukti TF (bisa banyak)'}
            </span>
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => setPayFiles(Array.from(e.target.files ?? []))}
            />
          </label>
          <button
            type="button"
            disabled={uploadingPay || !payNominal}
            onClick={handleAddPayment}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            {uploadingPay ? 'Mengunggah...' : 'Simpan'}
          </button>
        </div>
      </div>

      {draft.payments.length === 0 ? (
        <p className="rounded-lg border border-dashed border-stone-200 p-4 text-center text-xs text-stone-400">
          Belum ada catatan pembayaran.
        </p>
      ) : (
        <div className="space-y-2.5">
          {draft.payments.map((p) => (
            <div key={p.id} className="rounded-xl border border-stone-200 bg-white p-3.5">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-stone-900 px-2 py-0.5 text-[11px] font-bold text-white">
                      {p.jenis}
                    </span>
                    <span className="font-mono text-sm font-bold text-stone-900 tabular-nums">
                      {formatRupiah(p.nominal)}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-stone-500">
                    Tanggal: {formatDateId(p.tanggalBayar)}
                    {p.catatan ? ` · ${p.catatan}` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeletePayment(p.id)}
                  className="p-1 text-stone-400 hover:text-rose-600"
                  title="Hapus pembayaran"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              {p.proofs.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {p.proofs.map((pf) => (
                    <button
                      key={pf.id}
                      type="button"
                      onClick={() => onPreviewImage(apiUrl(pf.fileUrl))}
                      className="group relative h-16 w-16 overflow-hidden rounded-lg border border-stone-200 bg-stone-100"
                    >
                      <img
                        src={apiUrl(pf.fileUrl)}
                        alt={pf.fileName}
                        className="h-full w-full object-cover transition-transform group-hover:scale-105"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
