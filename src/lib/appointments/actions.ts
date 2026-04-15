'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export async function proposeSlot(input: {
  workspaceId: string
  datetime: string
  durationMinutes: number
  location: string | null
  notes: string | null
}): Promise<void> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Non autenticato')

  const { error } = await supabase.from('appointment_slots').insert({
    workspace_id: input.workspaceId,
    proposed_by_id: user.id,
    datetime: input.datetime,
    duration_minutes: input.durationMinutes,
    location: input.location?.trim() || null,
    notes: input.notes?.trim() || null,
  })

  if (error) throw error

  revalidatePath('/appointments')
  revalidatePath('/client/appointments')
}

export async function confirmSlot(slotId: string): Promise<void> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Non autenticato')

  const { error } = await supabase
    .from('appointment_slots')
    .update({ status: 'confirmed' })
    .eq('id', slotId)

  if (error) throw error

  revalidatePath('/appointments')
  revalidatePath('/client/appointments')
}

export async function cancelSlot(slotId: string): Promise<void> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Non autenticato')

  const { error } = await supabase
    .from('appointment_slots')
    .update({ status: 'cancelled' })
    .eq('id', slotId)

  if (error) throw error

  revalidatePath('/appointments')
  revalidatePath('/client/appointments')
}
