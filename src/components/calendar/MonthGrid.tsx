// src/components/calendar/MonthGrid.tsx
import DayCell from './DayCell'
import { groupEventsByDay } from '@/lib/calendar/dates'
import type { CalendarEvent } from '@/lib/types'

const WEEKDAYS = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom']

interface Props {
  year: number
  month: number // 0-indexed
  today: Date
  selectedIso: string
  events: CalendarEvent[]
  onSelectDay: (iso: string) => void
}

function isoFor(year: number, month: number, day: number): string {
  const d = new Date(year, month, day)
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

export default function MonthGrid({
  year,
  month,
  today,
  selectedIso,
  events,
  onSelectDay,
}: Props) {
  const firstDayOfWeek = (new Date(year, month, 1).getDay() + 6) % 7 // Mon = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const daysInPrevMonth = new Date(year, month, 0).getDate()

  const cells: Array<{ day: number | null; iso: string; isOtherMonth: boolean }> = []

  for (let i = firstDayOfWeek - 1; i >= 0; i--) {
    const d = daysInPrevMonth - i
    cells.push({ day: d, iso: isoFor(year, month - 1, d), isOtherMonth: true })
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ day: d, iso: isoFor(year, month, d), isOtherMonth: false })
  }
  let trailing = 1
  while (cells.length % 7 !== 0) {
    cells.push({ day: trailing, iso: isoFor(year, month + 1, trailing), isOtherMonth: true })
    trailing++
  }

  const grouped = groupEventsByDay(events)
  const todayIso = isoFor(today.getFullYear(), today.getMonth(), today.getDate())

  return (
    <section
      aria-label="Calendario mese"
      className="overflow-hidden rounded-[12px] border border-[var(--border)]"
    >
      <div
        className="grid grid-cols-7 bg-[var(--surface)] border-b border-[var(--border)]"
        aria-hidden="true"
      >
        {WEEKDAYS.map((w) => (
          <div
            key={w}
            className="p-2 text-center text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]"
          >
            {w}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-[1px] bg-[var(--border)]">
        {cells.map(({ day, iso, isOtherMonth }) => {
          const weekday = new Date(`${iso}T00:00:00`).getDay()
          const isWeekend = weekday === 0 || weekday === 6
          return (
            <DayCell
              key={iso}
              iso={iso}
              day={day}
              events={grouped.get(iso) ?? []}
              isToday={iso === todayIso}
              isSelected={iso === selectedIso}
              isOtherMonth={isOtherMonth}
              isWeekend={isWeekend}
              onSelect={onSelectDay}
            />
          )
        })}
      </div>
    </section>
  )
}
