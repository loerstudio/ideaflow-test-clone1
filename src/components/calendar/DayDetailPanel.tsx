// src/components/calendar/DayDetailPanel.tsx
import EventPill from './EventPill'
import { formatDayTitle } from '@/lib/calendar/dates'
import type { CalendarEntityType, CalendarEvent } from '@/lib/types'

interface Props {
  day: Date
  events: CalendarEvent[]
  /**
   * DOM id applied to the panel heading so a parent dialog/drawer can wire
   * `aria-labelledby` to it. Required to keep the Accessible Name dynamic
   * with the selected day instead of a generic static label.
   */
  titleId: string
}

const CHIP_LABEL: Record<CalendarEntityType, (n: number) => string> = {
  post: (n) => `${n} post`,
  appointment: (n) => `${n} ${n === 1 ? 'appuntamento' : 'appuntamenti'}`,
  idea: (n) => `${n} ${n === 1 ? 'idea' : 'idee'}`,
}

export default function DayDetailPanel({ day, events, titleId }: Props) {
  const count = { post: 0, appointment: 0, idea: 0 }
  for (const ev of events) count[ev.type] += 1

  return (
    <aside
      aria-labelledby={titleId}
      className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 min-h-[400px]"
    >
      <h2
        id={titleId}
        className="text-[13px] font-bold capitalize m-0 text-[var(--text-primary)]"
      >
        {formatDayTitle(day)}
      </h2>
      <p className="mt-1 text-[11px] text-[var(--text-muted)]">
        {events.length === 0 ? 'Nessun evento' : `${events.length} eventi programmati`}
      </p>

      {events.length > 0 && (
        <div className="mt-3 mb-4 flex flex-wrap gap-2">
          {(['post', 'appointment', 'idea'] as const)
            .filter((t) => count[t] > 0)
            .map((t) => (
              <span
                key={t}
                className="inline-flex items-center rounded-full bg-[rgba(168,85,247,0.08)] px-2 py-[2px] text-[10px] font-semibold text-[var(--accent-light)]"
              >
                {CHIP_LABEL[t](count[t])}
              </span>
            ))}
        </div>
      )}

      {events.length === 0 ? (
        <div className="mt-4 rounded-[8px] border border-dashed border-[var(--border)] p-10 text-center text-[12px] text-[var(--text-muted)]">
          Questo giorno è libero.
        </div>
      ) : (
        <div className="flex flex-col gap-[6px]">
          {events.map((ev) => (
            <EventPill key={ev.id} event={ev} size="detail" />
          ))}
        </div>
      )}
    </aside>
  )
}
