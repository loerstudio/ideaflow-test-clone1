// src/lib/calendar/queries.ts
import { createClient } from '@/lib/supabase/server'
import type {
  CalendarAppointmentEvent,
  CalendarEntityType,
  CalendarEvent,
  CalendarIdeaEvent,
  CalendarPostEvent,
  PostStatus,
  SlotStatus,
} from '@/lib/types'

export interface GetCalendarEventsArgs {
  workspaceId: string
  monthStart: Date
  monthEnd: Date // exclusive upper bound
  types: CalendarEntityType[]
}

function isoDate(d: Date): string {
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

function isoTime(d: Date): string {
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  return `${hh}:${mm}`
}

/**
 * Aggregate posts + appointment_slots + video_ideas into a single sorted
 * CalendarEvent list for the given month and entity types.
 *
 * Contract:
 * - Only queries sources whose types are in args.types.
 * - Date range is [monthStart, monthEnd). monthEnd exclusive.
 * - Cancelled slots excluded.
 * - Sort: date asc, then appointment(time asc) before post before idea.
 */
export async function getCalendarEvents(
  args: GetCalendarEventsArgs,
): Promise<CalendarEvent[]> {
  const supabase = await createClient()
  const { workspaceId, monthStart, monthEnd, types } = args

  const promises: Promise<CalendarEvent[]>[] = []

  if (types.includes('post')) {
    promises.push(
      (async () => {
        const { data, error } = await supabase
          .from('posts')
          .select('id, title, scheduled_at, status')
          .eq('workspace_id', workspaceId)
          .gte('scheduled_at', monthStart.toISOString())
          .lt('scheduled_at', monthEnd.toISOString())
        if (error) throw error
        return (data ?? []).map<CalendarPostEvent>((row: Record<string, unknown>) => ({
          id: row.id as string,
          type: 'post',
          date: isoDate(new Date(row.scheduled_at as string)),
          title: row.title as string,
          href: `/posts/${row.id as string}`,
          status: row.status as PostStatus,
        }))
      })(),
    )
  }

  if (types.includes('appointment')) {
    promises.push(
      (async () => {
        const { data, error } = await supabase
          .from('appointment_slots')
          .select('id, datetime, duration_minutes, location, status, notes')
          .eq('workspace_id', workspaceId)
          .gte('datetime', monthStart.toISOString())
          .lt('datetime', monthEnd.toISOString())
          .in('status', ['proposed', 'confirmed'])
        if (error) throw error
        return (data ?? []).map<CalendarAppointmentEvent>((row: Record<string, unknown>) => {
          const when = new Date(row.datetime as string)
          return {
            id: row.id as string,
            type: 'appointment',
            date: isoDate(when),
            title: (row.notes as string | null) ?? 'Appuntamento',
            href: `/appointments#slot-${row.id as string}`,
            time: isoTime(when),
            duration_minutes: (row.duration_minutes as number) ?? 60,
            location: (row.location as string | null) ?? null,
            slotStatus: row.status as SlotStatus,
          }
        })
      })(),
    )
  }

  if (types.includes('idea')) {
    promises.push(
      (async () => {
        const { data, error } = await supabase
          .from('video_ideas')
          .select('id, title, deadline')
          .eq('workspace_id', workspaceId)
          .gte('deadline', isoDate(monthStart))
          .lt('deadline', isoDate(monthEnd))
        if (error) throw error
        return (data ?? []).map<CalendarIdeaEvent>((row: Record<string, unknown>) => ({
          id: row.id as string,
          type: 'idea',
          date: row.deadline as string,
          title: row.title as string,
          href: `/ideas#idea-${row.id as string}`,
        }))
      })(),
    )
  }

  const results = await Promise.all(promises)
  const flat = results.flat()

  const typeRank: Record<CalendarEntityType, number> = {
    appointment: 0,
    post: 1,
    idea: 2,
  }
  return flat.sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? -1 : 1
    if (a.type !== b.type) return typeRank[a.type] - typeRank[b.type]
    if (a.type === 'appointment' && b.type === 'appointment') {
      return a.time.localeCompare(b.time)
    }
    return 0
  })
}
