// src/test/calendar/EventPill.test.tsx
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import EventPill from '@/components/calendar/EventPill'
import type { CalendarEvent } from '@/lib/types'

const post: CalendarEvent = {
  id: 'p1',
  type: 'post',
  date: '2026-04-15',
  title: 'Reel estate',
  href: '/posts/p1',
  status: 'scheduled',
}
const appt: CalendarEvent = {
  id: 's1',
  type: 'appointment',
  date: '2026-04-15',
  title: 'Call Rossi',
  href: '/appointments#slot-s1',
  time: '14:30',
  duration_minutes: 60,
  location: 'Online',
  slotStatus: 'confirmed',
}
const idea: CalendarEvent = {
  id: 'i1',
  type: 'idea',
  date: '2026-04-15',
  title: 'Brand 2026',
  href: '/ideas#idea-i1',
}

describe('EventPill', () => {
  it('renders post variant with title only, no time prefix', () => {
    render(<EventPill event={post} size="compact" />)
    expect(screen.getByText('Reel estate')).toBeDefined()
    expect(screen.queryByText(/^\d{2}:\d{2}$/)).toBeNull()
  })

  it('renders appointment variant with HH:mm prefix', () => {
    render(<EventPill event={appt} size="compact" />)
    expect(screen.getByText('14:30')).toBeDefined()
    expect(screen.getByText('Call Rossi')).toBeDefined()
  })

  it('renders idea variant with italic text', () => {
    const { container } = render(<EventPill event={idea} size="compact" />)
    expect(container.querySelector('.italic')).not.toBeNull()
  })

  it('exposes entity type via sr-only label for screen readers', () => {
    render(<EventPill event={post} size="compact" />)
    const srLabel = screen.getByText(/Post:/)
    expect(srLabel.className).toContain('sr-only')
  })

  it('detail size shows metadata line for appointment (duration + location)', () => {
    render(<EventPill event={appt} size="detail" />)
    expect(screen.getByText(/60 min/)).toBeDefined()
    expect(screen.getByText(/Online/)).toBeDefined()
  })

  it('applies focus-visible ring class for WCAG 2.4.7 compliance', () => {
    const { container } = render(<EventPill event={post} size="compact" />)
    const link = container.querySelector('a')
    expect(link?.className).toMatch(/focus-visible:ring-2/)
  })
})
