// src/lib/calendar/actions.ts
'use server'

import { monthEnd, monthStart } from '@/lib/calendar/dates'
import { getCalendarEvents } from '@/lib/calendar/queries'
import { getActiveWorkspace } from '@/lib/workspace/queries'
import type { CalendarEntityType, CalendarEvent } from '@/lib/types'

export interface FetchCalendarMonthInput {
  year: number
  /** 0-indexed (0 = January). */
  month: number
  types: CalendarEntityType[]
}

/**
 * Client-callable server action used by `CalendarScreen` when the user
 * navigates months or changes the entity filter. Scopes to the currently
 * active workspace.
 */
export async function fetchCalendarMonth(
  input: FetchCalendarMonthInput,
): Promise<CalendarEvent[]> {
  const workspace = await getActiveWorkspace()
  if (!workspace) return []
  return getCalendarEvents({
    workspaceId: workspace.id,
    monthStart: monthStart(input.year, input.month),
    monthEnd: monthEnd(input.year, input.month),
    types: input.types,
  })
}
