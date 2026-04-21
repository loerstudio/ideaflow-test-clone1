// src/components/calendar/EventPill.tsx
import Link from 'next/link'
import type { CalendarEntityType, CalendarEvent } from '@/lib/types'

interface Props {
  event: CalendarEvent
  size: 'compact' | 'detail'
}

const SR_LABEL: Record<CalendarEntityType, string> = {
  post: 'Post:',
  appointment: 'Appuntamento:',
  idea: 'Idea:',
}

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--background)]'

const BASE_COMPACT =
  `block truncate rounded-[5px] border-l-[3px] px-[7px] py-[3px] text-[11px] leading-tight no-underline hover:brightness-110 transition ${FOCUS}`
const BASE_DETAIL =
  `block rounded-[6px] border-l-[3px] px-[11px] py-[7px] text-[12px] leading-snug no-underline hover:brightness-110 transition ${FOCUS}`

const VARIANT_POST =
  'bg-[rgba(168,85,247,0.12)] border-l-[var(--accent)] text-[var(--text-primary)]'
// Darker/denser gradient than before so white text keeps 4.5:1 across the full stop range.
const VARIANT_APPT =
  'border-l-[var(--accent-light)] text-white font-medium bg-[linear-gradient(135deg,rgba(109,40,217,0.90),rgba(88,28,175,0.95))]'
const VARIANT_IDEA =
  'bg-[rgba(192,132,252,0.05)] border-l-dashed border-l-[rgba(192,132,252,0.55)] text-[var(--text-muted)] italic'

export default function EventPill({ event, size }: Props) {
  const base = size === 'compact' ? BASE_COMPACT : BASE_DETAIL
  const variant =
    event.type === 'post'
      ? VARIANT_POST
      : event.type === 'appointment'
        ? VARIANT_APPT
        : VARIANT_IDEA

  // Stop both click and keyboard activation from bubbling up to the day cell button.
  const stop = (e: React.SyntheticEvent) => e.stopPropagation()

  return (
    <Link
      href={event.href}
      className={`${base} ${variant}`}
      onClick={stop}
      onKeyDown={stop}
    >
      <span className="sr-only">{SR_LABEL[event.type]} </span>
      {event.type === 'appointment' && (
        <span className="mr-[4px] font-mono text-[10px] opacity-90">{event.time}</span>
      )}
      <span className={size === 'compact' ? 'truncate' : ''}>{event.title}</span>
      {size === 'detail' && event.type === 'appointment' && (
        <span className="mt-[2px] block text-[10px] font-normal opacity-85">
          {event.duration_minutes} min
          {event.location ? ` · ${event.location}` : ''}
        </span>
      )}
      {size === 'detail' && event.type === 'post' && (
        <span className="mt-[2px] block text-[10px] font-normal opacity-70">
          Status: {event.status}
        </span>
      )}
    </Link>
  )
}
