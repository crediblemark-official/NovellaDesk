import { Check, Plus, Search } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'

interface SearchSelectOrCreateProps {
  label: string
  required?: boolean
  placeholder?: string
  value: string
  options: string[]
  onChange: (value: string) => void
}

export function SearchSelectOrCreate({
  label,
  required,
  placeholder,
  value,
  options,
  onChange,
}: SearchSelectOrCreateProps) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  const trimmed = value.trim()
  const filtered = useMemo(() => {
    const q = trimmed.toLowerCase()
    if (!q) return options.slice(0, 8)
    return options.filter((opt) => opt.toLowerCase().includes(q)).slice(0, 8)
  }, [options, trimmed])

  const exactMatch = useMemo(
    () => options.some((opt) => opt.toLowerCase() === trimmed.toLowerCase()),
    [options, trimmed],
  )
  const isCreatingNew = Boolean(trimmed && !exactMatch)

  return (
    <div ref={containerRef} className="relative">
      <label className="block">
        <span className="text-xs font-medium text-stone-600">
          {label}
          {required ? ' *' : ''}
        </span>
        <div className="relative mt-1">
          {!isCreatingNew && (
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
          )}
          <input
            required={required}
            type="text"
            placeholder={placeholder}
            value={value}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              onChange(e.target.value)
              setOpen(true)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setOpen(false)
            }}
            className={`h-9 w-full rounded-lg border border-stone-300 bg-white pr-3 text-sm focus:border-amber-500 focus:outline-none ${
              isCreatingNew ? 'pl-3' : 'pl-8'
            }`}
          />
        </div>
      </label>

      {open && (filtered.length > 0 || (trimmed && !exactMatch)) && (
        <div className="absolute left-0 right-0 z-50 mt-1 max-h-48 overflow-y-auto rounded-lg border border-stone-200 bg-white py-1 shadow-lg">
          {filtered.map((opt) => {
            const isSelected = opt.toLowerCase() === trimmed.toLowerCase()
            return (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  onChange(opt)
                  setOpen(false)
                }}
                className="flex w-full items-center justify-between px-3 py-1.5 text-left text-xs text-stone-800 hover:bg-amber-50"
              >
                <span className="truncate font-medium">{opt}</span>
                {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-amber-600" />}
              </button>
            )
          })}

          {trimmed && !exactMatch && (
            <button
              type="button"
              onClick={() => {
                onChange(trimmed)
                setOpen(false)
              }}
              className="flex w-full items-center gap-1.5 border-t border-stone-100 bg-amber-50/60 px-3 py-1.5 text-left text-xs font-semibold text-amber-800 hover:bg-amber-100"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Buat baru: &ldquo;{trimmed}&rdquo;</span>
            </button>
          )}
        </div>
      )}
    </div>
  )
}
