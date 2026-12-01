import { Image as ImageIcon } from 'lucide-react'
import { formatDateId, formatRupiah, getStatusMeta } from '../lib/format'
import type { OrderRecord } from '../types/novella'

interface OrdersDesktopTableProps {
  orders: OrderRecord[]
  loading: boolean
  onSelect: (order: OrderRecord) => void
}

export function OrdersDesktopTable({ orders, loading, onSelect }: OrdersDesktopTableProps) {
  return (
    <section className="hidden bg-white md:block">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-stone-200 bg-stone-900 text-[11px] font-bold uppercase tracking-wider text-stone-100">
              <th className="px-3 py-2">No</th>
              <th className="px-3 py-2">Pembawa &amp; Penulis</th>
              <th className="px-3 py-2">Judul &amp; Spesifikasi</th>
              <th className="px-3 py-2">Req &amp; Revisi</th>
              <th className="px-3 py-2">Merch &amp; Bonus</th>
              <th className="px-3 py-2 text-right">Tagihan</th>
              <th className="px-3 py-2 text-right">Terbayar (DP)</th>
              <th className="px-3 py-2 text-right">Kekurangan</th>
              <th className="px-3 py-2">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {orders.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-3 py-8 text-center text-xs text-stone-400">
                  {loading ? 'Memuat data...' : 'Tidak ada data yang cocok dengan filter.'}
                </td>
              </tr>
            ) : (
              orders.map((order) => {
                const status = getStatusMeta(order.statusPembayaran)
                const proofCount = order.payments.reduce((s, p) => s + p.proofs.length, 0)
                const dpRecord = order.payments.find((p) => p.jenis === 'DP')
                const rowAccent =
                  order.statusPembayaran === 'LUNAS'
                    ? 'border-l-emerald-500'
                    : order.statusPembayaran === 'CICILAN'
                      ? 'border-l-sky-500'
                      : order.statusPembayaran === 'DP'
                        ? 'border-l-amber-500'
                        : 'border-l-rose-500'

                return (
                  <tr
                    key={order.id}
                    onClick={() => onSelect(order)}
                    className={`cursor-pointer border-l-3 transition-colors odd:bg-white even:bg-stone-50/40 hover:bg-amber-50/70 ${rowAccent}`}
                  >
                    <td className="px-3 py-2 font-mono font-semibold text-stone-500">
                      {order.noUrut}
                    </td>
                    <td className="px-3 py-2">
                      <div className="font-semibold text-stone-900">{order.namaPenulis}</div>
                      <div className="text-[11px] text-stone-500">
                        {order.pembawaNaskah} · {formatDateId(order.tanggalMasuk)}
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      <div className="font-semibold text-stone-900">{order.judul}</div>
                      <div className="text-[11px] text-stone-500">
                        {order.jumlahHalaman} hal ·{' '}
                        <span className="font-semibold text-indigo-700">{order.ukuran}</span> ·{' '}
                        <span className="font-mono font-semibold text-stone-700">
                          {order.jumlahCetak} eks
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-2 text-[11px] text-stone-600">
                      <div>{order.requests.length} req · {order.revisions.length} rev</div>
                    </td>
                    <td className="px-3 py-2 text-[11px] text-stone-600">
                      <div>{order.merchandise.length} merch</div>
                      <div className="text-stone-400">
                        Dummy {order.cetakDummyQty} · {order.sertifikatKet || '-'}
                      </div>
                    </td>
                    <td className="px-3 py-2 text-right font-mono font-semibold text-stone-900 tabular-nums">
                      {formatRupiah(order.totalTagihanSementara)}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <div className="font-mono font-semibold text-emerald-700 tabular-nums">
                        {formatRupiah(order.totalTerbayar)}
                      </div>
                      {dpRecord && (
                        <div className="text-[10px] text-stone-400">
                          DP {formatDateId(dpRecord.tanggalBayar)}
                        </div>
                      )}
                      {proofCount > 0 && (
                        <div className="inline-flex items-center gap-0.5 text-[10px] font-medium text-amber-700">
                          <ImageIcon className="h-3 w-3" />
                          {proofCount} foto
                        </div>
                      )}
                    </td>
                    <td
                      className={`px-3 py-2 text-right font-mono font-bold tabular-nums ${
                        order.kekurangan > 0 ? 'text-rose-600' : 'text-emerald-700'
                      }`}
                    >
                      {formatRupiah(order.kekurangan)}
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold ${status.badgeClass}`}
                      >
                        {status.label}
                      </span>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}
