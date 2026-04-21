// src/test/calendar/dates.test.ts
import { describe, it, expect } from 'vitest'
import {
  monthStart,
  monthEnd,
  groupEventsByDay,
  formatDayTitle,
} from '@/lib/calendar/dates'
import type { CalendarEvent } from '@/lib/types'

describe('monthStart', () => {
  it('returns first of month at 00:00 local', () => {
    const d = monthStart(2026, 3) // April (0-indexed)
    expect(d.getFullYear()).toBe(2026)
    expect(d.getMonth()).toBe(3)
    expect(d.getDate()).toBe(1)
    expect(d.getHours()).toBe(0)
  })
})

describe('monthEnd', () => {
  it('returns first of NEXT month at 00:00 local', () => {
    const d = monthEnd(2026, 3) // April -> should be 1 May
    expect(d.getFullYear()).toBe(2026)
    expect(d.getMonth()).toBe(4)
    expect(d.getDate()).toBe(1)
  })

  it('handles December to January rollover', () => {
    const d = monthEnd(2026, 11) // December -> 1 Jan 2027
    expect(d.getFullYear()).toBe(2027)
    expect(d.getMonth()).toBe(0)
    expect(d.getDate()).toBe(1)
  })
})

describe('groupEventsByDay', () => {
  const events: CalendarEvent[] = [
    { id: 'p1', type: 'post', date: '2026-04-15', title: 'A', href: '/x', status: 'approved' },
    { id: 'a1', type: 'appointment', date: '2026-04-15', title: 'B', href: '/y', time: '14:30', duration_minutes: 60, location: null, slotStatus: 'confirmed' },
    { id: 'i1', type: 'idea', date: '2026-04-16', title: 'C', href: '/z' },
  ]

  it('buckets events by ISO date', () => {
    const grouped = groupEventsByDay(events)
    expect(grouped.get('2026-04-15')?.length).toBe(2)
    expect(grouped.get('2026-04-16')?.length).toBe(1)
    expect(grouped.get('2026-04-17')).toBeUndefined()
  })

  it('returns a Map keyed by ISO date', () => {
    const grouped = groupEventsByDay(events)
    expect(grouped).toBeInstanceOf(Map)
  })
})

describe('formatDayTitle', () => {
  it('returns italian long-form day title, capitalized', () => {
    // 2026-04-15 is Wednesday
    expect(formatDayTitle(new Date(2026, 3, 15))).toBe('Mercoledì 15 Aprile')
  })
})
