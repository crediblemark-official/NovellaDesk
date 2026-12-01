import { Calendar, ChevronDown, RotateCcw, SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'
import type { DateGranularity, DateTargetField, OrderFilters } from '../types/novella'

interface FilterBarProps {
  filters: OrderFilters
  onChange: (next: OrderFilters) => void
  onReset: () => void
}

type QuickTab = 'all' | 'belum_dp' | 'sudah_dp' | 'kurang' | 'lunas'

function getIsoWeekKey(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  if (!y || !m || !d) return ''
  const date = new Date(Date.UTC(y, m - 1, d))
  const dayNum = date.getUTCDay() || 7
  date.setUTCDate(date.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1))
  const weekNo = Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
  return `${date.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`
}

function toFilterDateValue(dateStr: string, granularity: DateGranularity): string {
  if (!dateStr || granularity === 'all') return ''
  if (granularity === 'date') return dateStr
  if (granularity === 'week') return getIsoWeekKey(dateStr)
  if (granularity === 'month') return dateStr.slice(0, 7)
  if (granularity === 'year') return dateStr.slice(0, 4)
  return ''
}

function getActiveTab(filters: OrderFilters): QuickTab {
  if (filters.dpFilter === 'no_dp') return 'belum_dp'
  if (filters.dpFilter === 'has_dp' && filters.pelunasanFilter === 'belum_lunas') return 'sudah_dp'
  if (filters.kekuranganFilter === 'ada_kekurangan') return 'kurang'
  if (filters.pelunasanFilter === 'lunas') return 'lunas'
  return 'all'
}

export function FilterBar({ filters, onChange, onReset }: FilterBarProps) {
  const [openExtra, setOpenExtra] = useState(false)
  const [pickedDate, setPickedDate] = useState(() => new Date().toISOString().slice(0, 10))

  const activeTab = getActiveTab(filters)
  const granularity = filters.granularity ?? 'all'
  const hasExtraFilter =
    filters.minCetak != null ||
    filters.maxCetak != null ||
    (filters.sortBy != null && filters.sortBy !== 'newest')
  const hasAnyFilter =
    Boolean(filters.search) || activeTab !== 'all' || granularity !== 'all' || hasExtraFilter

  function selectTab(tab: QuickTab) {
    if (tab === 'all') {
      onChange({ ...filters, dpFilter: 'all', pelunasanFilter: 'all', kekuranganFilter: 'all' })
    } else if (tab === 'belum_dp') {
      onChange({ ...filters, dpFilter: 'no_dp', pelunasanFilter: 'all', kekuranganFilter: 'all' })
    } else if (tab === 'sudah_dp') {
      onChange({
        ...filters,
        dpFilter: 'has_dp',
        pelunasanFilter: 'belum_lunas',
        kekuranganFilter: 'all',
      })
    } else if (tab === 'kurang') {
      onChange({
        ...filters,
        dpFilter: 'all',
        pelunasanFilter: 'all',
        kekuranganFilter: 'ada_kekurangan',
      })
    } else if (tab === 'lunas') {
      onChange({ ...filters, dpFilter: 'all', pelunasanFilter: 'lunas', kekuranganFilter: 'all' })
    }
  }

  function handleGranularityChange(nextGranularity: DateGranularity) {
    onChange({
      ...filters,
      granularity: nextGranularity,
      dateValue: toFilterDateValue(pickedDate, nextGranularity),
    })
  }

  function handleDatePick(nextDate: string) {
    setPickedDate(nextDate)
    onChange({
      ...filters,
      dateValue: toFilterDateValue(nextDate, granularity),
    })
  }

  return (
    <section className="relative bg-white px-4 py-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Kiri: Quick Status Tabs (1-klik) */}
        <div className="flex items-center gap-1 overflow-x-auto">
          {(
            [
              { id: 'all', label: 'Semua', active: 'bg-stone-900 text-white' },
              { id: 'belum_dp', label: 'Belum DP', active: 'bg-rose-600 text-white' },
              { id: 'sudah_dp', label: 'Sudah DP', active: 'bg-amber-600 text-white' },
              { id: 'kurang', label: 'Ada Kurang', active: 'bg-rose-600 text-white' },
              { id: 'lunas', label: 'Lunas', active: 'bg-emerald-600 text-white' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => selectTab(tab.id)}
              className={`shrink-0 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                activeTab === tab.id
                  ? tab.active
                  : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Kanan: Periode + Unified Date Selector + Opsi Lainnya */}
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex h-7 items-center rounded-md border border-stone-200 bg-stone-50 pl-2 pr-1">
            <Calendar className="mr-1.5 h-3.5 w-3.5 shrink-0 text-stone-400" />
            <select
              value={granularity}
              onChange={(e) => handleGranularityChange(e.target.value as DateGranularity)}
              className="border-0 bg-transparent pr-1 text-xs font-medium text-stone-700 focus:outline-none focus:ring-0"
            >
              <option value="all">Semua Waktu</option>
              <option value="date">Per Tanggal</option>
              <option value="week">Per Minggu</option>
              <option value="month">Per Bulan</option>
              <option value="year">Per Tahun</option>
            </select>
          </div>

          {granularity !== 'all' && (
            <>
              <select
                value={filters.dateTarget ?? 'tanggalMasuk'}
                onChange={(e) =>
                  onChange({ ...filters, dateTarget: e.target.value as DateTargetField })
                }
                className="h-7 rounded-md border border-stone-200 bg-white px-2 text-xs font-medium text-stone-700 focus:outline-none"
              >
                <option value="tanggalMasuk">Tgl Masuk</option>
                <option value="dpDate">Tgl DP</option>
                <option value="pelunasanDate">Tgl Lunas</option>
              </select>

              <input
                type="date"
                value={pickedDate}
                onChange={(e) => handleDatePick(e.target.value)}
                className="h-7 rounded-md border border-amber-300 bg-amber-50/40 px-2 text-xs font-medium text-stone-800 focus:outline-none"
              />

              {granularity !== 'date' && filters.dateValue && (
                <span className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-amber-800">
                  {filters.dateValue}
                </span>
              )}
            </>
          )}

          {/* Popover Cetak & Urut */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenExtra((v) => !v)}
              className={`inline-flex h-7 items-center gap-1 rounded-md border px-2.5 text-xs font-medium transition-colors ${
                openExtra || hasExtraFilter
                  ? 'border-amber-300 bg-amber-50 text-amber-800'
                  : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
              }`}
            >
              <SlidersHorizontal className="h-3 w-3" />
              <span>Cetak &amp; Urut</span>
              <ChevronDown className="h-3 w-3 opacity-60" />
            </button>

            {openExtra && (
              <div className="absolute right-0 z-40 mt-1.5 w-64 rounded-xl border border-stone-200 bg-white p-3 shadow-lg">
                <div className="space-y-3">
                  <div>
                    <div className="mb-1 text-[11px] font-semibold text-stone-500">
                      Jumlah Cetak (eksemplar)
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={0}
                        placeholder="Min"
                        value={filters.minCetak ?? ''}
                        onChange={(e) =>
                          onChange({
                            ...filters,
                            minCetak: e.target.value ? Number(e.target.value) : null,
                          })
                        }
                        className="h-7 w-full rounded-md border border-stone-200 px-2 font-mono text-xs focus:border-amber-500 focus:outline-none"
                      />
                      <span className="text-stone-400">–</span>
                      <input
                        type="number"
                        min={0}
                        placeholder="Max"
                        value={filters.maxCetak ?? ''}
                        onChange={(e) =>
                          onChange({
                            ...filters,
                            maxCetak: e.target.value ? Number(e.target.value) : null,
                          })
                        }
                        className="h-7 w-full rounded-md border border-stone-200 px-2 font-mono text-xs focus:border-amber-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="mb-1 text-[11px] font-semibold text-stone-500">Urutkan</div>
                    <select
                      value={filters.sortBy ?? 'newest'}
                      onChange={(e) =>
                        onChange({
                          ...filters,
                          sortBy: e.target.value as OrderFilters['sortBy'],
                        })
                      }
                      className="h-7 w-full rounded-md border border-stone-200 bg-white px-2 text-xs font-medium text-stone-700 focus:border-amber-500 focus:outline-none"
                    >
                      <option value="newest">Terbaru</option>
                      <option value="no_urut">No Urut</option>
                      <option value="kekurangan_desc">Kekurangan Terbesar</option>
                      <option value="tagihan_desc">Tagihan Terbesar</option>
                      <option value="cetak_desc">Cetak Terbanyak</option>
                    </select>
                  </div>
                </div>
              </div>
            )}
          </div>

          {hasAnyFilter && (
            <button
              type="button"
              onClick={() => {
                setOpenExtra(false)
                onReset()
              }}
              className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium text-rose-600 hover:bg-rose-50"
              title="Reset filter"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          )}
        </div>
      </div>
    </section>
  )
}
