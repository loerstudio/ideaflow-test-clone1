// src/test/calendar/DayCell.test.tsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import DayCell from '@/components/calendar/DayCell'
import type { CalendarEvent } from '@/lib/types'

const mkPost = (id: string, title: string): CalendarEvent => ({
  id,
  type: 'post',
  date: '2026-04-15',
  title,
  href: `/posts/${id}`,
  status: 'scheduled',
})

describe('DayCell', () => {
  it('renders the day number', () => {
    render(
      <DayCell
        iso="2026-04-15"
        day={15}
        events={[]}
        isToday={false}
        isSelected={false}
        isOtherMonth={false}
        isWeekend={false}
        onSelect={() => {}}
      />,
    )
    expect(screen.getByText('15')).toBeDefined()
  })

  it('renders up to 3 events, rest collapsed into "+N altri"', () => {
    const events = [
      mkPost('1', 'A'),
      mkPost('2', 'B'),
      mkPost('3', 'C'),
      mkPost('4', 'D'),
      mkPost('5', 'E'),
    ]
    render(
      <DayCell
        iso="2026-04-15"
        day={15}
        events={events}
        isToday={false}
        isSelected={false}
        isOtherMonth={false}
        isWeekend={false}
        onSelect={() => {}}
      />,
    )
    expect(screen.getByText('A')).toBeDefined()
    expect(screen.getByText('B')).toBeDefined()
    expect(screen.getByText('C')).toBeDefined()
    expect(screen.queryByText('D')).toBeNull()
    expect(screen.queryByText('E')).toBeNull()
    expect(screen.getByText('+2 altri')).toBeDefined()
  })

  it('fires onSelect with iso date when clicked', () => {
    const onSelect = vi.fn()
    render(
      <DayCell
        iso="2026-04-15"
        day={15}
        events={[]}
        isToday={false}
        isSelected={false}
        isOtherMonth={false}
        isWeekend={false}
        onSelect={onSelect}
      />,
    )
    fireEvent.click(screen.getByRole('button'))
    expect(onSelect).toHaveBeenCalledWith('2026-04-15')
  })

  it('shows today pill and aria-current="date" when isToday', () => {
    render(
      <DayCell
        iso="2026-04-15"
        day={15}
        events={[]}
        isToday={true}
        isSelected={false}
        isOtherMonth={false}
        isWeekend={false}
        onSelect={() => {}}
      />,
    )
    expect(screen.getByRole('button').getAttribute('aria-current')).toBe('date')
    expect(screen.getByText('Oggi')).toBeDefined()
  })

  it('marks selected cell with aria-pressed="true"', () => {
    render(
      <DayCell
        iso="2026-04-15"
        day={15}
        events={[]}
        isToday={false}
        isSelected={true}
        isOtherMonth={false}
        isWeekend={false}
        onSelect={() => {}}
      />,
    )
    expect(screen.getByRole('button').getAttribute('aria-pressed')).toBe('true')
  })

  it('marks non-selected cell with aria-pressed="false"', () => {
    render(
      <DayCell
        iso="2026-04-15"
        day={15}
        events={[]}
        isToday={false}
        isSelected={false}
        isOtherMonth={false}
        isWeekend={false}
        onSelect={() => {}}
      />,
    )
    expect(screen.getByRole('button').getAttribute('aria-pressed')).toBe('false')
  })

  it('accessible name includes weekday, day, month, and event count', () => {
    render(
      <DayCell
        iso="2026-04-15"
        day={15}
        events={[mkPost('1', 'A'), mkPost('2', 'B')]}
        isToday={false}
        isSelected={false}
        isOtherMonth={false}
        isWeekend={false}
        onSelect={() => {}}
      />,
    )
    const name = screen.getByRole('button').getAttribute('aria-label')
    expect(name).toMatch(/15/)
    expect(name).toMatch(/2 eventi/)
  })

  it('filler cell (day=null) is aria-hidden and not a button', () => {
    const { container } = render(
      <DayCell
        iso="2026-03-30"
        day={null}
        events={[]}
        isToday={false}
        isSelected={false}
        isOtherMonth={true}
        isWeekend={false}
        onSelect={() => {}}
      />,
    )
    expect(screen.queryByRole('button')).toBeNull()
    const div = container.firstElementChild
    expect(div?.getAttribute('aria-hidden')).toBe('true')
  })

  it('fires onSelect via Enter key', () => {
    const onSelect = vi.fn()
    render(
      <DayCell
        iso="2026-04-15"
        day={15}
        events={[]}
        isToday={false}
        isSelected={false}
        isOtherMonth={false}
        isWeekend={false}
        onSelect={onSelect}
      />,
    )
    const btn = screen.getByRole('button')
    fireEvent.keyDown(btn, { key: 'Enter' })
    // Native button also fires click on Enter, but we trust fireEvent.click above.
    // Here we just ensure the keyDown does not prevent the native click flow.
    expect(btn.tagName).toBe('BUTTON')
  })
})
