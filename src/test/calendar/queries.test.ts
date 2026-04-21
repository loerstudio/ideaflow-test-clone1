// src/test/calendar/queries.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { getCalendarEvents } from '@/lib/calendar/queries'

const mockChain = {
  posts: vi.fn(),
  slots: vi.fn(),
  ideas: vi.fn(),
}

vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => ({
    from: (table: string) => {
      if (table === 'posts') return mockChain.posts()
      if (table === 'appointment_slots') return mockChain.slots()
      if (table === 'video_ideas') return mockChain.ideas()
      throw new Error(`unexpected table: ${table}`)
    },
  }),
}))

beforeEach(() => {
  vi.clearAllMocks()
})

function thenable(rows: unknown[]) {
  const terminal = {
    then: (cb: (r: { data: unknown; error: null }) => unknown) =>
      cb({ data: rows, error: null }),
  }
  const withIn = { ...terminal, in: () => terminal }
  const withLt = { ...terminal, lt: () => withIn }
  const withGte = { ...terminal, gte: () => withLt }
  const withEq = { ...terminal, eq: () => withGte }
  return { select: () => withEq }
}

describe('getCalendarEvents', () => {
  it('returns unified events for types=[post,appointment,idea] in month range', async () => {
    mockChain.posts.mockReturnValue(
      thenable([
        { id: 'p1', title: 'Post A', scheduled_at: '2026-04-10T09:00:00Z', status: 'scheduled' },
      ]),
    )
    mockChain.slots.mockReturnValue(
      thenable([
        {
          id: 's1',
          datetime: '2026-04-15T14:30:00Z',
          duration_minutes: 60,
          location: null,
          status: 'confirmed',
          notes: 'Call con Rossi',
        },
      ]),
    )
    mockChain.ideas.mockReturnValue(
      thenable([{ id: 'i1', title: 'Idea X', deadline: '2026-04-20' }]),
    )

    const events = await getCalendarEvents({
      workspaceId: 'w1',
      monthStart: new Date(2026, 3, 1),
      monthEnd: new Date(2026, 4, 1),
      types: ['post', 'appointment', 'idea'],
    })

    expect(events.length).toBe(3)
    expect(events.find((e) => e.type === 'post')?.id).toBe('p1')
    expect(events.find((e) => e.type === 'appointment')?.id).toBe('s1')
    expect(events.find((e) => e.type === 'idea')?.id).toBe('i1')
  })

  it('skips a source when its type is not in the filter', async () => {
    mockChain.posts.mockReturnValue(
      thenable([
        { id: 'p1', title: 'P', scheduled_at: '2026-04-10T09:00:00Z', status: 'scheduled' },
      ]),
    )

    await getCalendarEvents({
      workspaceId: 'w1',
      monthStart: new Date(2026, 3, 1),
      monthEnd: new Date(2026, 4, 1),
      types: ['post'],
    })

    expect(mockChain.posts).toHaveBeenCalled()
    expect(mockChain.slots).not.toHaveBeenCalled()
    expect(mockChain.ideas).not.toHaveBeenCalled()
  })

  it('sorts events on same day with appointments first', async () => {
    mockChain.posts.mockReturnValue(
      thenable([
        { id: 'p1', title: 'P', scheduled_at: '2026-04-15T00:00:00Z', status: 'scheduled' },
      ]),
    )
    mockChain.slots.mockReturnValue(
      thenable([
        {
          id: 's1',
          datetime: '2026-04-15T14:30:00Z',
          duration_minutes: 60,
          location: null,
          status: 'confirmed',
          notes: null,
        },
      ]),
    )
    mockChain.ideas.mockReturnValue(
      thenable([{ id: 'i1', title: 'I', deadline: '2026-04-15' }]),
    )

    const events = await getCalendarEvents({
      workspaceId: 'w1',
      monthStart: new Date(2026, 3, 1),
      monthEnd: new Date(2026, 4, 1),
      types: ['post', 'appointment', 'idea'],
    })

    const order = events.map((e) => e.type)
    expect(order[0]).toBe('appointment')
  })
})
