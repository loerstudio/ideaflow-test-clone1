// src/components/calendar/CalendarHeader.tsx
'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import CalendarFilter from './CalendarFilter'
import NewItemDropdown from './NewItemDropdown'
import type { CalendarEntityType } from '@/lib/types'

const MONTH_LABEL = new Intl.DateTimeFormat('it-IT', { month: 'long' })

interface Props {
  year: number
  month: number // 0-indexed
  today: Date
  filter: CalendarEntityType[]
  onPrev: () => void
  onNext: () => void
  onToday: () => void
  onFilterChange: (next: CalendarEntityType[]) => void
}

export default function CalendarHeader({
  year,
  month,
  today,
  filter,
  onPrev,
  onNext,
  onToday,
  onFilterChange,
}: Props) {
  const monthName = MONTH_LABEL.format(new Date(year, month, 1))
  const title = `${monthName.charAt(0).toUpperCase()}${monthName.slice(1)} ${year}`

  const alreadyOnToday =
    year === today.getFullYear() && month === today.getMonth()

  const navBtn =
    'flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--border)] text-[var(--text-muted)] transition hover:border-[var(--border-hover)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]'

  return (
    <div className="flex flex-wrap items-center gap-2 mb-5">
      <button
        type="button"
        onClick={onPrev}
        aria-label="Mese precedente"
        className={navBtn}
      >
        <ChevronLeft size={16} aria-hidden="true" />
      </button>

      <h1 className="m-0 text-[20px] font-bold tracking-tight capitalize text-[var(--text-primary)]">
        {title}
      </h1>

      <button
        type="button"
        onClick={onNext}
        aria-label="Mese successivo"
        className={navBtn}
      >
        <ChevronRight size={16} aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={onToday}
        aria-disabled={alreadyOnToday || undefined}
        className="inline-flex items-center rounded-full px-3 py-1.5 text-[12px] font-semibold text-white transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--background)] aria-disabled:opacity-60"
        style={{
          background: 'linear-gradient(135deg, #8B47D6, #6D28D9)',
          boxShadow: '0 0 12px rgba(139,71,214,0.3)',
        }}
      >
        Oggi
      </button>

      <div className="flex-1" />

      <CalendarFilter value={filter} onChange={onFilterChange} />
      <NewItemDropdown />
    </div>
  )
}
