import { Image as ImageIcon } from 'lucide-react'
import { formatDateId, formatRupiah, getStatusMeta } from '../lib/format'
import type { OrderRecord } from '../types/novella'

interface OrdersMobileCardsProps {
  orders: OrderRecord[]
  loading: boolean
  onSelect: (order: OrderRecord) => void
}

export function OrdersMobileCards({ orders, loading, onSelect }: OrdersMobileCardsProps) {
  return (
    <section className="divide-y divide-stone-200 border-y border-stone-200 bg-white md:hidden">
      {orders.length === 0 ? (
        <div className="p-8 text-center text-sm text-stone-400">
          {loading ? 'Memuat data...' : 'Tidak ada data yang cocok dengan filter.'}
        </div>
      ) : (
        orders.map((order) => {
          const status = getStatusMeta(order.statusPembayaran)
          const proofCount = order.payments.reduce((s, p) => s + p.proofs.length, 0)
          const cardAccent =
            order.statusPembayaran === 'LUNAS'
              ? 'border-l-emerald-500'
              : order.statusPembayaran === 'CICILAN'
                ? 'border-l-sky-500'
                : order.statusPembayaran === 'DP'
                  ? 'border-l-amber-500'
                  : 'border-l-rose-500'

          return (
            <div
              key={order.id}
              onClick={() => onSelect(order)}
              className={`border-l-4 p-3 active:bg-stone-50 ${cardAccent}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-stone-600">
                      #{order.noUrut}
                    </span>
                    <span className="text-[11px] text-stone-400">
                      {formatDateId(order.tanggalMasuk)}
                    </span>
                  </div>
                  <h3 className="mt-1 truncate text-sm font-bold text-stone-900">{order.judul}</h3>
                  <p className="text-xs text-stone-500">
                    {order.namaPenulis} · {order.pembawaNaskah}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${status.badgeClass}`}
                >
                  {status.label}
                </span>
              </div>

              <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px] text-stone-600">
                <span className="rounded bg-stone-100 px-2 py-0.5">
                  {order.jumlahHalaman} hal · {order.ukuran}
                </span>
                <span className="rounded bg-stone-100 px-2 py-0.5 font-mono font-semibold">
                  Cetak {order.jumlahCetak} eks
                </span>
                {proofCount > 0 && (
                  <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-2 py-0.5 text-amber-800">
                    <ImageIcon className="h-3 w-3" />
                    {proofCount} bukti TF
                  </span>
                )}
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 border-t border-stone-100 pt-2.5 text-xs">
                <div>
                  <div className="text-[10px] text-stone-400">Tagihan</div>
                  <div className="font-mono font-semibold text-stone-800 tabular-nums">
                    {formatRupiah(order.totalTagihanSementara)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-stone-400">Terbayar</div>
                  <div className="font-mono font-semibold text-emerald-700 tabular-nums">
                    {formatRupiah(order.totalTerbayar)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-stone-400">Kekurangan</div>
                  <div
                    className={`font-mono font-bold tabular-nums ${
                      order.kekurangan > 0 ? 'text-rose-600' : 'text-emerald-700'
                    }`}
                  >
                    {formatRupiah(order.kekurangan)}
                  </div>
                </div>
              </div>
            </div>
          )
        })
      )}
    </section>
  )
}
