// src/components/calendar/DayCell.tsx
import EventPill from './EventPill'
import { formatDayTitle } from '@/lib/calendar/dates'
import type { CalendarEvent } from '@/lib/types'

interface Props {
  iso: string // yyyy-mm-dd
  day: number | null // null = leading/trailing filler
  events: CalendarEvent[]
  isToday: boolean
  isSelected: boolean
  isOtherMonth: boolean
  isWeekend: boolean
  onSelect: (iso: string) => void
}

const MAX_VISIBLE = 3

export default function DayCell({
  iso,
  day,
  events,
  isToday,
  isSelected,
  isOtherMonth,
  isWeekend,
  onSelect,
}: Props) {
  // Filler cell: decorative only. Kept as visual spacer, ignored by AT.
  if (day === null) {
    return (
      <div
        aria-hidden="true"
        className="min-h-[110px] bg-[var(--surface)] opacity-35"
      />
    )
  }

  const visible = events.slice(0, MAX_VISIBLE)
  const overflow = events.length - visible.length

  const bgClass = isWeekend ? 'bg-[var(--surface)]' : 'bg-[var(--background)]'
  const ring = isSelected
    ? 'shadow-[inset_0_0_0_2px_var(--accent-light)] bg-[rgba(192,132,252,0.04)]'
    : isToday
      ? 'shadow-[inset_0_0_0_1.5px_var(--accent)]'
      : ''

  const daynumClass =
    isToday || isSelected
      ? 'text-[var(--accent-light)] font-bold'
      : 'text-[var(--text-muted)] font-semibold'

  // Accessible name: "Mercoledì 15 Aprile, oggi, 2 eventi"
  const parts = [formatDayTitle(new Date(`${iso}T00:00:00`))]
  if (isToday) parts.push('oggi')
  parts.push(`${events.length} ${events.length === 1 ? 'evento' : 'eventi'}`)
  const ariaLabel = parts.join(', ')

  const focusRing =
    'focus-visible:outline-none focus-visible:shadow-[inset_0_0_0_2px_var(--accent)]'
  const otherMonth = isOtherMonth ? 'opacity-35' : ''

  return (
    <button
      type="button"
      aria-current={isToday ? 'date' : undefined}
      aria-pressed={isSelected}
      aria-label={ariaLabel}
      onClick={() => onSelect(iso)}
      className={`relative min-h-[110px] p-2 cursor-pointer text-left transition ${bgClass} ${ring} ${otherMonth} ${focusRing}`}
    >
      <span className={`inline-block text-[12px] mb-1 ${daynumClass}`}>{day}</span>
      {isToday && (
        <span className="ml-1.5 inline-block rounded-full bg-[rgba(168,85,247,0.20)] px-1.5 py-[1px] align-top text-[9px] font-bold uppercase tracking-wider text-[var(--accent-light)]">
          Oggi
        </span>
      )}
      <div className="flex flex-col gap-[2px]">
        {visible.map((ev) => (
          <EventPill key={ev.id} event={ev} size="compact" />
        ))}
        {overflow > 0 && (
          <span className="inline-block mt-[2px] rounded-[4px] bg-[rgba(168,85,247,0.08)] px-1.5 py-[1px] text-[10px] font-semibold text-[var(--accent-light)]">
            +{overflow} {overflow === 1 ? 'altro' : 'altri'}
          </span>
        )}
      </div>
    </button>
  )
}
