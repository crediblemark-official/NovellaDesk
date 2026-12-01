import { ImagePlus, Plus, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { createOrder, uploadProofFiles } from '../lib/api'
import type { OrderRecord, PaymentProof } from '../types/novella'
import type { CalculatorPrefill } from './PriceCalculatorModal'
import { SearchSelectOrCreate } from './SearchSelectOrCreate'

interface NewOrderModalProps {
  open: boolean
  existingOrders?: OrderRecord[]
  prefill?: CalculatorPrefill | null
  onClose: () => void
  onCreated: (order: OrderRecord) => void
}

export function NewOrderModal({
  open,
  existingOrders = [],
  prefill,
  onClose,
  onCreated,
}: NewOrderModalProps) {
  const [pembawaNaskah, setPembawaNaskah] = useState('')
  const [namaPenulis, setNamaPenulis] = useState('')
  const [judul, setJudul] = useState('')
  const [jumlahHalaman, setJumlahHalaman] = useState(150)
  const [ukuran, setUkuran] = useState('A5')
  const [jumlahCetak, setJumlahCetak] = useState(100)
  const [cetakDummyQty, setCetakDummyQty] = useState(1)
  const [sertifikatKet, setSertifikatKet] = useState('1 penulis')
  const [totalTagihanSementara, setTotalTagihanSementara] = useState('')
  const [lainLain, setLainLain] = useState('')
  const [tanggalMasuk, setTanggalMasuk] = useState(new Date().toISOString().slice(0, 10))
  const [dpNominal, setDpNominal] = useState('')
  const [dpFiles, setDpFiles] = useState<File[]>([])
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (prefill) {
      setUkuran(prefill.ukuran)
      setJumlahHalaman(prefill.jumlahHalaman)
      setJumlahCetak(prefill.jumlahCetak)
      setTotalTagihanSementara(String(prefill.totalTagihanSementara))
      setLainLain(prefill.lainLain)
    }
  }, [prefill])

  const judulOptions = useMemo(
    () => Array.from(new Set(existingOrders.map((o) => o.judul).filter(Boolean))),
    [existingOrders],
  )
  const penulisOptions = useMemo(
    () => Array.from(new Set(existingOrders.map((o) => o.namaPenulis).filter(Boolean))),
    [existingOrders],
  )
  const pembawaOptions = useMemo(
    () =>
      Array.from(
        new Set(
          existingOrders.map((o) => o.pembawaNaskah).filter((v) => Boolean(v) && v !== '-'),
        ),
      ),
    [existingOrders],
  )

  if (!open) return null

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!judul.trim() || !namaPenulis.trim()) return
    setSubmitting(true)
    try {
      let proofs: PaymentProof[] = []
      if (dpFiles.length > 0) {
        proofs = await uploadProofFiles(dpFiles)
      }

      const payments =
        Number(dpNominal) > 0
          ? [
              {
                id: '',
                orderId: '',
                jenis: 'DP' as const,
                nominal: Number(dpNominal),
                tanggalBayar: tanggalMasuk,
                catatan: 'DP awal saat input naskah',
                proofs,
              },
            ]
          : []

      const created = await createOrder({
        pembawaNaskah: pembawaNaskah.trim() || '-',
        namaPenulis: namaPenulis.trim(),
        judul: judul.trim(),
        jumlahHalaman: Number(jumlahHalaman) || 0,
        ukuran,
        jumlahCetak: Number(jumlahCetak) || 0,
        cetakDummyQty: Number(cetakDummyQty) || 0,
        sertifikatKet: sertifikatKet.trim(),
        lainLain: lainLain.trim(),
        totalTagihanSementara: Number(totalTagihanSementara) || 0,
        tanggalMasuk,
        requests: [],
        revisions: [],
        merchandise: [],
        payments,
      })

      onCreated(created)
      setJudul('')
      setNamaPenulis('')
      setPembawaNaskah('')
      setTotalTagihanSementara('')
      setDpNominal('')
      setDpFiles([])
      onClose()
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/40 p-4 backdrop-blur-[2px]">
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
          <h2 className="text-base font-bold text-stone-900">Tambah Catatan Transaksi</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-stone-500 hover:bg-stone-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <SearchSelectOrCreate
                label="Judul Buku"
                required
                placeholder="Cari atau buat judul baru..."
                value={judul}
                options={judulOptions}
                onChange={setJudul}
              />
            </div>
            <SearchSelectOrCreate
              label="Nama Penulis"
              required
              placeholder="Cari atau buat nama penulis..."
              value={namaPenulis}
              options={penulisOptions}
              onChange={setNamaPenulis}
            />
            <SearchSelectOrCreate
              label="Pembawa Naskah"
              placeholder="Cari atau buat pembawa..."
              value={pembawaNaskah}
              options={pembawaOptions}
              onChange={setPembawaNaskah}
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-stone-600">Halaman</span>
              <input
                type="number"
                value={jumlahHalaman}
                onChange={(e) => setJumlahHalaman(Number(e.target.value))}
                className="mt-1 h-9 w-full rounded-lg border border-stone-300 px-3 font-mono text-sm focus:border-amber-500 focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-stone-600">Ukuran</span>
              <select
                value={ukuran}
                onChange={(e) => setUkuran(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-stone-300 bg-white px-2.5 text-sm focus:border-amber-500 focus:outline-none"
              >
                <option value="A6">A6</option>
                <option value="A5">A5</option>
                <option value="UNESCO">UNESCO</option>
                <option value="B5">B5</option>
                <option value="A4">A4</option>
                <option value="Custom">Custom</option>
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-stone-600">Jumlah Cetak</span>
              <input
                type="number"
                value={jumlahCetak}
                onChange={(e) => setJumlahCetak(Number(e.target.value))}
                className="mt-1 h-9 w-full rounded-lg border border-stone-300 px-3 font-mono text-sm focus:border-amber-500 focus:outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="block">
              <span className="text-xs font-medium text-stone-600">Cetak Dummy (pcs)</span>
              <input
                type="number"
                value={cetakDummyQty}
                onChange={(e) => setCetakDummyQty(Number(e.target.value))}
                className="mt-1 h-9 w-full rounded-lg border border-stone-300 px-3 font-mono text-sm focus:border-amber-500 focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-stone-600">Sertifikat</span>
              <input
                type="text"
                value={sertifikatKet}
                onChange={(e) => setSertifikatKet(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-stone-300 px-3 text-sm focus:border-amber-500 focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-stone-600">Tanggal Masuk</span>
              <input
                type="date"
                value={tanggalMasuk}
                onChange={(e) => setTanggalMasuk(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-stone-300 px-3 text-sm focus:border-amber-500 focus:outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 border-t border-stone-200 pt-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-medium text-stone-600">
                Total Tagihan Sementara (Rp)
              </span>
              <input
                type="number"
                placeholder="2000000"
                value={totalTagihanSementara}
                onChange={(e) => setTotalTagihanSementara(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-stone-300 bg-white px-3 font-mono text-sm font-semibold focus:border-amber-500 focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-stone-600">Nilai DP Awal (Opsional)</span>
              <input
                type="number"
                placeholder="500000"
                value={dpNominal}
                onChange={(e) => setDpNominal(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-stone-300 bg-white px-3 font-mono text-sm focus:border-amber-500 focus:outline-none"
              />
            </label>
            <div className="sm:col-span-2">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-stone-300 bg-stone-50 px-3 py-2 text-xs font-medium text-stone-700 hover:border-amber-500">
                <ImagePlus className="h-4 w-4 text-amber-600" />
                <span>
                  {dpFiles.length > 0
                    ? `${dpFiles.length} foto bukti DP dipilih`
                    : 'Unggah Bukti TF DP (bisa banyak)'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => setDpFiles(Array.from(e.target.files ?? []))}
                />
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-stone-100 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {submitting ? 'Menyimpan...' : 'Simpan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
