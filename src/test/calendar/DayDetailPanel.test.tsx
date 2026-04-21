// src/test/calendar/DayDetailPanel.test.tsx
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import DayDetailPanel from '@/components/calendar/DayDetailPanel'
import type { CalendarEvent } from '@/lib/types'

const day = new Date(2026, 3, 15)
const events: CalendarEvent[] = [
  { id: 'p1', type: 'post', date: '2026-04-15', title: 'Post A', href: '/posts/p1', status: 'scheduled' },
  { id: 'p2', type: 'post', date: '2026-04-15', title: 'Post B', href: '/posts/p2', status: 'scheduled' },
  {
    id: 's1',
    type: 'appointment',
    date: '2026-04-15',
    title: 'Call',
    href: '/appointments#slot-s1',
    time: '14:30',
    duration_minutes: 60,
    location: null,
    slotStatus: 'confirmed',
  },
  { id: 'i1', type: 'idea', date: '2026-04-15', title: 'Brand', href: '/ideas#idea-i1' },
]

describe('DayDetailPanel', () => {
  it('shows day title as heading level 2', () => {
    render(<DayDetailPanel day={day} events={events} titleId="t1" />)
    const heading = screen.getByRole('heading', { level: 2 })
    expect(heading.textContent).toMatch(/Mercoledì 15 Aprile/)
    expect(heading.id).toBe('t1')
  })

  it('renders count chips only for non-zero types', () => {
    render(<DayDetailPanel day={day} events={events} titleId="t2" />)
    expect(screen.getByText('2 post')).toBeDefined()
    expect(screen.getByText('1 appuntamento')).toBeDefined()
    expect(screen.getByText('1 idea')).toBeDefined()
  })

  it('shows empty state when events is empty', () => {
    render(<DayDetailPanel day={day} events={[]} titleId="t3" />)
    expect(screen.getByText(/Questo giorno è libero/i)).toBeDefined()
    expect(screen.getByText('Nessun evento')).toBeDefined()
  })

  it('renders detail-size EventPill for each event', () => {
    render(<DayDetailPanel day={day} events={events} titleId="t4" />)
    expect(screen.getByText('Post A')).toBeDefined()
    expect(screen.getByText('Post B')).toBeDefined()
    expect(screen.getByText('Call')).toBeDefined()
    expect(screen.getByText('Brand')).toBeDefined()
  })
})
