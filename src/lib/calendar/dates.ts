// src/lib/calendar/dates.ts
import type { CalendarEvent } from '@/lib/types'

/**
 * First day of the given month at 00:00 local time.
 * @param month 0-indexed (0 = January, 11 = December)
 */
export function monthStart(year: number, month: number): Date {
  return new Date(year, month, 1, 0, 0, 0, 0)
}

/**
 * First day of the NEXT month at 00:00 local time.
 * Used as an exclusive upper bound for month range queries.
 */
export function monthEnd(year: number, month: number): Date {
  return new Date(year, month + 1, 1, 0, 0, 0, 0)
}

/**
 * Bucket events into a Map keyed by their ISO date (yyyy-mm-dd).
 * Events within the same day keep their input order.
 */
export function groupEventsByDay(events: CalendarEvent[]): Map<string, CalendarEvent[]> {
  const map = new Map<string, CalendarEvent[]>()
  for (const ev of events) {
    const list = map.get(ev.date)
    if (list) list.push(ev)
    else map.set(ev.date, [ev])
  }
  return map
}

const DAY_FORMATTER = new Intl.DateTimeFormat('it-IT', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

/**
 * "Mercoledì 15 Aprile" — italian long-form, weekday and month capitalized.
 *
 * Node's `Intl.DateTimeFormat('it-IT')` output varies by version (some emit
 * `"mercoledì 15 aprile"`, some `"mercoledì 15 Aprile"`). We normalize by
 * capitalizing the first letter of every alphabetic word so the contract
 * is stable across runtimes.
 */
export function formatDayTitle(date: Date): string {
  const raw = DAY_FORMATTER.format(date)
  return raw.replace(/(^|\s)(\p{L})/gu, (_, sep, ch) => sep + ch.toUpperCase())
}
