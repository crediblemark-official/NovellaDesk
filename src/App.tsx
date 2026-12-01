import {
  BarChart3,
  Calculator,
  Cloud,
  Download,
  FileSpreadsheet,
  HardDrive,
  Minus,
  Plus,
  RefreshCw,
  Search,
  Square,
  Table2,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { FilterBar } from './components/FilterBar'
import { InsightView } from './components/InsightView'
import { NewOrderModal } from './components/NewOrderModal'
import { OrderDetailDrawer } from './components/OrderDetailDrawer'
import { OrdersDesktopTable } from './components/OrdersDesktopTable'
import { OrdersMobileCards } from './components/OrdersMobileCards'
import { type CalculatorPrefill, PriceCalculatorModal } from './components/PriceCalculatorModal'
import { SplashScreen } from './components/SplashScreen'
import { fetchOrders } from './lib/api'
import { exportOrdersToCsv } from './lib/exportCsv'
import { formatRupiah } from './lib/format'
import type { OrderFilters, OrderRecord, OrderSummary } from './types/novella'

const INITIAL_FILTERS: OrderFilters = {
  search: '',
  granularity: 'all',
  dateTarget: 'tanggalMasuk',
  dateValue: '',
  dpFilter: 'all',
  pelunasanFilter: 'all',
  kekuranganFilter: 'all',
  minCetak: null,
  maxCetak: null,
  sortBy: 'newest',
}

export function App() {
  const [filters, setFilters] = useState<OrderFilters>(INITIAL_FILTERS)
  const [orders, setOrders] = useState<OrderRecord[]>([])
  const [summary, setSummary] = useState<OrderSummary>({
    totalOrders: 0,
    totalEksemplar: 0,
    totalTagihan: 0,
    totalDp: 0,
    totalPelunasan: 0,
    totalTerbayar: 0,
    totalKekurangan: 0,
  })
  const [dbMode, setDbMode] = useState<'postgres' | 'local-json'>('local-json')
  const [storageMode, setStorageMode] = useState<'s3' | 'local'>('local')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null)
  const [activeView, setActiveView] = useState<'table' | 'insight'>('table')
  const [showNewModal, setShowNewModal] = useState(false)
  const [showCalcModal, setShowCalcModal] = useState(false)
  const [orderPrefill, setOrderPrefill] = useState<CalculatorPrefill | null>(null)
  const [showSplash, setShowSplash] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 850)
    return () => clearTimeout(timer)
  }, [])

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetchOrders(filters)
      setOrders(res.items)
      setSummary(res.summary)
      setDbMode(res.mode)
      setStorageMode(res.storageMode)
      setSelectedOrder((prev) =>
        prev ? (res.items.find((i) => i.id === prev.id) ?? prev) : null,
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data')
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData()
    }, 150)
    return () => clearTimeout(timer)
  }, [loadData])

  function handleUpdated(updated: OrderRecord) {
    setSelectedOrder(updated)
    void loadData()
  }

  function handleDeleted() {
    setSelectedOrder(null)
    void loadData()
  }

  const isTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window

  async function handleWindowAction(action: 'minimize' | 'maximize' | 'close') {
    if (!isTauri) return
    const { getCurrentWindow } = await import('@tauri-apps/api/window')
    const win = getCurrentWindow()
    if (action === 'minimize') await win.minimize()
    else if (action === 'maximize') await win.toggleMaximize()
    else await win.close()
  }

  return (
    <div className="min-h-screen bg-white text-stone-900">
      <SplashScreen visible={showSplash} />
      {/* Compact Full-Width Sticky Header */}
      <header
        data-tauri-drag-region
        className="sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur-md"
      >
        <div
          data-tauri-drag-region
          className="flex w-full items-center justify-between gap-3 px-4 py-2"
        >
          <div className="flex shrink-0 items-center gap-2.5">
            <img
              src="/novella-logo.png"
              alt="Penerbit Novella"
              className="h-7 w-auto object-contain"
            />
          </div>

          <div className="relative flex flex-1 items-center">
            <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-stone-400" />
            <input
              type="text"
              placeholder="Cari judul, penulis, pembawa naskah..."
              value={filters.search ?? ''}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              className="h-8 w-full rounded-lg border border-stone-200 bg-stone-50 pl-8 pr-3 text-xs text-stone-800 placeholder:text-stone-400 focus:border-amber-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <div className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/70 px-2.5 py-1 text-[11px] font-medium text-emerald-800 lg:flex">
              <Cloud className="h-3.5 w-3.5 text-emerald-600" />
              <span>{dbMode === 'postgres' ? 'PostgreSQL' : 'Local Sync'}</span>
              <span className="text-emerald-300">|</span>
              <HardDrive className="h-3.5 w-3.5 text-amber-600" />
              <span>{storageMode === 's3' ? 'Object S3' : 'Local Storage'}</span>
            </div>

            <button
              type="button"
              onClick={() => void loadData()}
              className="rounded-lg border border-stone-200 bg-white p-1.5 text-stone-600 hover:bg-stone-100"
              title="Refresh"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>

            {isTauri && (
              <div className="ml-1 flex items-center gap-0.5 border-l border-stone-200 pl-2">
                <button
                  type="button"
                  onClick={() => void handleWindowAction('minimize')}
                  className="rounded p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-900"
                  title="Minimize"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleWindowAction('maximize')}
                  className="rounded p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-900"
                  title="Maximize"
                >
                  <Square className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleWindowAction('close')}
                  className="rounded p-1.5 text-stone-500 hover:bg-rose-100 hover:text-rose-700"
                  title="Tutup"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="w-full divide-y divide-stone-200 pb-24">
        {/* Compact Full-Width KPI Strip with Semantic Colors */}
        <section className="flex snap-x snap-mandatory gap-0 overflow-x-auto divide-x divide-stone-200 bg-white md:grid md:grid-cols-4 md:overflow-visible">
          <div className="min-w-[66%] shrink-0 snap-start border-t-2 border-t-indigo-600 bg-indigo-50/30 px-3.5 py-2.5 md:min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-700">
              Total Tagihan
            </div>
            <div className="mt-0.5 font-mono text-base font-bold text-stone-900 tabular-nums sm:text-lg">
              {formatRupiah(summary.totalTagihan)}
            </div>
            <div className="text-[11px] text-stone-500">
              {summary.totalOrders} judul · {summary.totalEksemplar.toLocaleString('id-ID')} eks
            </div>
          </div>

          <div className="min-w-[66%] shrink-0 snap-start border-t-2 border-t-emerald-600 bg-emerald-50/30 px-3.5 py-2.5 md:min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
              Total Terbayar
            </div>
            <div className="mt-0.5 font-mono text-base font-bold text-emerald-700 tabular-nums sm:text-lg">
              {formatRupiah(summary.totalTerbayar)}
            </div>
            <div className="text-[11px] text-stone-500">
              DP: {formatRupiah(summary.totalDp)}
            </div>
          </div>

          <div className="min-w-[66%] shrink-0 snap-start border-t-2 border-t-rose-600 bg-rose-50/30 px-3.5 py-2.5 md:min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-rose-700">
              Total Kekurangan
            </div>
            <div
              className={`mt-0.5 font-mono text-base font-bold tabular-nums sm:text-lg ${
                summary.totalKekurangan > 0 ? 'text-rose-600' : 'text-emerald-700'
              }`}
            >
              {formatRupiah(summary.totalKekurangan)}
            </div>
            <div className="text-[11px] text-stone-500">Piutang aktif terfilter</div>
          </div>

          <div className="min-w-[66%] shrink-0 snap-start border-t-2 border-t-amber-500 bg-amber-50/30 px-3.5 py-2.5 md:min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-700">
              Total Pelunasan
            </div>
            <div className="mt-0.5 font-mono text-base font-bold text-amber-800 tabular-nums sm:text-lg">
              {formatRupiah(summary.totalPelunasan)}
            </div>
            <div className="flex items-center gap-1 text-[11px] text-stone-500">
              <FileSpreadsheet className="h-3 w-3 text-amber-600" />
              Siap ekspor CSV
            </div>
          </div>
        </section>

        <FilterBar
          filters={filters}
          onChange={setFilters}
          onReset={() => setFilters(INITIAL_FILTERS)}
        />

        {error && (
          <div className="mx-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700 sm:mx-0">
            {error} — Pastikan server API berjalan (`bun run api`).
          </div>
        )}

        {activeView === 'insight' ? (
          <InsightView orders={orders} onSelectOrder={setSelectedOrder} />
        ) : (
          <>
            <OrdersDesktopTable orders={orders} loading={loading} onSelect={setSelectedOrder} />
            <OrdersMobileCards orders={orders} loading={loading} onSelect={setSelectedOrder} />
          </>
        )}
      </main>

      {/* Floating macOS-style Bottom Dock */}
      <nav
        aria-label="Menu utama"
        className="fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-2xl border border-stone-200/90 bg-white/90 px-2 py-1.5 shadow-xl backdrop-blur-xl"
      >
        <button
          type="button"
          onClick={() => setActiveView('table')}
          className={`flex min-w-[60px] flex-col items-center justify-center gap-0.5 rounded-xl px-2.5 py-1.5 text-[10px] font-semibold transition-all hover:-translate-y-0.5 active:scale-95 ${
            activeView === 'table'
              ? 'bg-stone-900 text-white shadow-xs'
              : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
          }`}
        >
          <Table2 className="h-4 w-4" />
          <span>Transaksi</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('insight')}
          className={`flex min-w-[60px] flex-col items-center justify-center gap-0.5 rounded-xl px-2.5 py-1.5 text-[10px] font-semibold transition-all hover:-translate-y-0.5 active:scale-95 ${
            activeView === 'insight'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
          }`}
        >
          <BarChart3 className="h-4 w-4" />
          <span>Insight</span>
        </button>

        <div className="mx-0.5 h-7 w-px bg-stone-200" />

        <button
          type="button"
          onClick={() => setShowCalcModal(true)}
          className="flex min-w-[60px] flex-col items-center justify-center gap-0.5 rounded-xl px-2.5 py-1.5 text-[10px] font-semibold text-amber-800 transition-all hover:-translate-y-0.5 hover:bg-amber-50 active:scale-95"
          title="Kalkulator Harga Cetak"
        >
          <Calculator className="h-4 w-4 text-amber-600" />
          <span>Kalkulator</span>
        </button>

        <button
          type="button"
          onClick={() => void exportOrdersToCsv(orders)}
          disabled={orders.length === 0}
          className="flex min-w-[60px] flex-col items-center justify-center gap-0.5 rounded-xl px-2.5 py-1.5 text-[10px] font-semibold text-indigo-700 transition-all hover:-translate-y-0.5 hover:bg-indigo-50 active:scale-95 disabled:opacity-40"
          title="Ekspor CSV"
        >
          <Download className="h-4 w-4" />
          <span>Ekspor</span>
        </button>

        <button
          type="button"
          onClick={() => setShowNewModal(true)}
          className="flex min-w-[60px] flex-col items-center justify-center gap-0.5 rounded-xl bg-amber-600 px-2.5 py-1.5 text-[10px] font-semibold text-white shadow-xs transition-all hover:-translate-y-0.5 hover:bg-amber-700 active:scale-95"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah</span>
        </button>
      </nav>

      <OrderDetailDrawer
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
        onUpdated={handleUpdated}
        onDeleted={handleDeleted}
      />

      <NewOrderModal
        open={showNewModal}
        existingOrders={orders}
        prefill={orderPrefill}
        onClose={() => {
          setShowNewModal(false)
          setOrderPrefill(null)
        }}
        onCreated={() => void loadData()}
      />

      <PriceCalculatorModal
        open={showCalcModal}
        onClose={() => setShowCalcModal(false)}
        onApplyToOrder={(prefill) => {
          setShowCalcModal(false)
          setOrderPrefill(prefill)
          setShowNewModal(true)
        }}
      />
    </div>
  )
}

export default App
