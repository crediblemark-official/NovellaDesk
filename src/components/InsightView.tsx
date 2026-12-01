import { AlertCircle, BookOpen, Gift, TrendingUp, Users } from 'lucide-react'
import { useMemo } from 'react'
import { formatDateId, formatRupiah, getStatusMeta } from '../lib/format'
import { computeOrderInsights } from '../lib/insights'
import type { OrderRecord } from '../types/novella'

interface InsightViewProps {
  orders: OrderRecord[]
  onSelectOrder: (order: OrderRecord) => void
}

export function InsightView({ orders, onSelectOrder }: InsightViewProps) {
  const ins = useMemo(() => computeOrderInsights(orders), [orders])

  if (orders.length === 0) {
    return (
      <section className="bg-white p-12 text-center">
        <TrendingUp className="mx-auto mb-2 h-8 w-8 text-stone-300" />
        <div className="text-sm font-semibold text-stone-700">
          Tidak ada data untuk dianalisis
        </div>
        <p className="mt-1 text-xs text-stone-400">
          Ubah atau reset filter di atas untuk melihat insight penerbitan.
        </p>
      </section>
    )
  }

  return (
    <div className="divide-y divide-stone-200 bg-white">
      {/* Row 1: Metrik Kinerja */}
      <section className="grid grid-cols-2 divide-x divide-y divide-stone-200 md:grid-cols-4 md:divide-y-0">
        <div className="p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
            Rasio Pelunasan
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold text-stone-900 tabular-nums">
              {ins.collectionRatePct}%
            </span>
            <span className="text-xs text-stone-500">terbayar</span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-stone-100">
            <div
              className="h-full rounded-full bg-emerald-600 transition-all"
              style={{ width: `${ins.collectionRatePct}%` }}
            />
          </div>
        </div>

        <div className="p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-700">
            Rata-rata Tagihan / Judul
          </div>
          <div className="mt-1 font-mono text-xl font-bold text-stone-900 tabular-nums">
            {formatRupiah(ins.avgBillPerOrder)}
          </div>
          <div className="mt-1 text-[11px] text-stone-500">
            Dari {ins.totalOrders} judul terfilter
          </div>
        </div>

        <div className="p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-700">
            Rata-rata Cetak &amp; Revisi
          </div>
          <div className="mt-1 font-mono text-xl font-bold text-stone-900 tabular-nums">
            {ins.avgCopiesPerOrder} eks
          </div>
          <div className="mt-1 text-[11px] text-stone-500">
            Rata-rata {ins.avgRevisionsPerOrder} revisi / buku
          </div>
        </div>

        <div className="p-4">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-600">
            Total Merchandise
          </div>
          <div className="mt-1 flex items-center gap-2 font-mono text-xl font-bold text-stone-900 tabular-nums">
            <Gift className="h-4 w-4 text-amber-600" />
            <span>{ins.totalMerchItems} pcs</span>
          </div>
          <div className="mt-1 text-[11px] text-stone-500">Akumulasi bonus/merchandise</div>
        </div>
      </section>

      {/* Row 2: Prioritas Penagihan + Performa Pembawa Naskah */}
      <section className="grid grid-cols-1 divide-y divide-stone-200 lg:grid-cols-2 lg:divide-x lg:divide-y-0">
        {/* Top Piutang */}
        <div className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-700">
              <AlertCircle className="h-3.5 w-3.5" />
              <span>Prioritas Penagihan (Kekurangan Terbesar)</span>
            </div>
            <span className="font-mono text-xs font-bold text-rose-600 tabular-nums">
              {formatRupiah(ins.totalRemaining)}
            </span>
          </div>

          {ins.topReceivables.length === 0 ? (
            <p className="rounded-lg border border-dashed border-emerald-200 bg-emerald-50/40 p-4 text-center text-xs font-medium text-emerald-700">
              Semua naskah pada filter ini sudah lunas!
            </p>
          ) : (
            <div className="divide-y divide-stone-100 border border-stone-200">
              {ins.topReceivables.map((o) => {
                const st = getStatusMeta(o.statusPembayaran)
                return (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => onSelectOrder(o)}
                    className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left transition-colors hover:bg-amber-50/60"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-stone-900">{o.judul}</div>
                      <div className="text-[11px] text-stone-500">
                        {o.namaPenulis} · {o.pembawaNaskah} · {formatDateId(o.tanggalMasuk)}
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="font-mono text-xs font-bold text-rose-600 tabular-nums">
                        {formatRupiah(o.kekurangan)}
                      </div>
                      <span
                        className={`inline-block rounded-full border px-1.5 py-0 text-[10px] font-semibold ${st.badgeClass}`}
                      >
                        {st.label}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Performa Pembawa Naskah */}
        <div className="p-4">
          <div className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-stone-600">
            <Users className="h-3.5 w-3.5 text-indigo-600" />
            <span>Performa Pembawa Naskah</span>
          </div>

          <div className="overflow-x-auto border border-stone-200">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-stone-200 bg-stone-50 text-[10px] font-bold uppercase tracking-wider text-stone-500">
                  <th className="px-3 py-2">Pembawa</th>
                  <th className="px-3 py-2 text-right">Judul</th>
                  <th className="px-3 py-2 text-right">Cetak</th>
                  <th className="px-3 py-2 text-right">Total Tagihan</th>
                  <th className="px-3 py-2 text-right">Kekurangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {ins.byCarrier.map((c) => (
                  <tr key={c.name} className="hover:bg-stone-50">
                    <td className="px-3 py-2 font-semibold text-stone-900">{c.name}</td>
                    <td className="px-3 py-2 text-right font-mono">{c.ordersCount}</td>
                    <td className="px-3 py-2 text-right font-mono">{c.totalCopies} eks</td>
                    <td className="px-3 py-2 text-right font-mono font-semibold text-stone-800 tabular-nums">
                      {formatRupiah(c.totalBilled)}
                    </td>
                    <td
                      className={`px-3 py-2 text-right font-mono font-bold tabular-nums ${
                        c.totalRemaining > 0 ? 'text-rose-600' : 'text-emerald-700'
                      }`}
                    >
                      {formatRupiah(c.totalRemaining)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Row 3: Distribusi Status & Ukuran Buku */}
      <section className="grid grid-cols-1 divide-y divide-stone-200 lg:grid-cols-2 lg:divide-x lg:divide-y-0">
        <div className="p-4">
          <div className="mb-3 text-xs font-bold uppercase tracking-wider text-stone-600">
            Distribusi Status Pembayaran
          </div>
          <div className="space-y-2.5">
            {ins.byStatus.map((s) => {
              const meta = getStatusMeta(s.status)
              const pct = ins.totalOrders > 0 ? Math.round((s.count / ins.totalOrders) * 100) : 0
              const barColor =
                s.status === 'LUNAS'
                  ? 'bg-emerald-500'
                  : s.status === 'CICILAN'
                    ? 'bg-sky-500'
                    : s.status === 'DP'
                      ? 'bg-amber-500'
                      : 'bg-rose-500'

              return (
                <div key={s.status} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                      <span className="font-mono text-stone-600">
                        {s.count} judul ({pct}%)
                      </span>
                    </div>
                    <span className="font-mono font-semibold text-stone-800 tabular-nums">
                      {formatRupiah(s.totalBilled)}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-100">
                    <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="p-4">
          <div className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-stone-600">
            <BookOpen className="h-3.5 w-3.5 text-amber-600" />
            <span>Ukuran Buku Terbanyak</span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {ins.bySize.map((sz) => (
              <div
                key={sz.ukuran}
                className="border border-stone-200 bg-stone-50/60 px-3 py-2.5"
              >
                <div className="text-xs font-bold text-indigo-700">{sz.ukuran}</div>
                <div className="mt-0.5 font-mono text-sm font-bold text-stone-900 tabular-nums">
                  {sz.totalCopies.toLocaleString('id-ID')} eks
                </div>
                <div className="text-[11px] text-stone-500">{sz.count} judul</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
