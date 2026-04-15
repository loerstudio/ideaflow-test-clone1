import { createClient } from '@/lib/supabase/server'
import type { AppointmentSlot } from '@/lib/types'

export async function getSlots(workspaceId: string): Promise<AppointmentSlot[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('appointment_slots')
    .select('*')
    .eq('workspace_id', workspaceId)
    .neq('status', 'cancelled')
    .order('datetime', { ascending: true })
  return (data ?? []) as AppointmentSlot[]
}

export async function getProposedByClientCount(): Promise<number> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return 0

  // Conta slot proposed che NON sono stati proposti dal freelancer corrente
  // (cioè proposti dal cliente — non confermati)
  const { count } = await supabase
    .from('appointment_slots')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'proposed')
    .neq('proposed_by_id', user.id)

  return count ?? 0
}
