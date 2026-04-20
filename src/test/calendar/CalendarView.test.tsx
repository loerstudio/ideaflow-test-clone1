// src/test/calendar/CalendarView.test.tsx
import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import CalendarView from '@/components/calendar/CalendarView'
import type { PostWithVersions } from '@/lib/types'

function makePost(overrides: Partial<PostWithVersions> = {}): PostWithVersions {
  return {
    id: '1',
    title: 'Post di test',
    status: 'draft',
    workspace_id: 'ws-1',
    scheduled_at: new Date().toISOString(),
    submitted_at: null,
    approved_at: null,
    published_at: null,
    publish_error: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    post_versions: [],
    post_approvals: [],
    ...overrides,
  }
}

describe('CalendarView', () => {
  it('mostra tutti i giorni della settimana', () => {
    render(<CalendarView posts={[]} />)
    ;['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'].forEach((d) => {
      expect(screen.getByText(d)).toBeDefined()
    })
  })

  it('mostra il mese corrente nel titolo', () => {
    render(<CalendarView posts={[]} />)
    const today = new Date()
    const monthName = today.toLocaleString('it-IT', { month: 'long' })
    expect(
      screen.getByText(new RegExp(monthName, 'i'))
    ).toBeDefined()
  })

  it('mostra il titolo del post nel giorno pianificato', () => {
    const post = makePost({ title: 'Post speciale' })
    render(<CalendarView posts={[post]} />)
    expect(screen.getByText('Post speciale')).toBeDefined()
  })

  it('naviga al mese precedente cliccando ←', () => {
    render(<CalendarView posts={[]} />)
    const prevMonth = new Date()
    prevMonth.setMonth(prevMonth.getMonth() - 1)
    const expectedName = prevMonth.toLocaleString('it-IT', { month: 'long' })
    fireEvent.click(screen.getByText('←'))
    expect(screen.getByText(new RegExp(expectedName, 'i'))).toBeDefined()
  })
})
