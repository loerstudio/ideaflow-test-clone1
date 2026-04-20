// src/lib/workspace/queries.ts
import { createClient } from '@/lib/supabase/server'
import { getActiveWorkspaceId } from './cookies'
import type { Workspace, AppUser } from '@/lib/types'

export interface AvailableClient {
  id: string
  email: string
  created_at: string
}

/** Client registrati nel sistema NON ancora associati al workspace dato. */
export async function getAvailableClients(workspaceId: string): Promise<AvailableClient[]> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('list_available_clients', {
    p_workspace_id: workspaceId,
  })
  if (error) throw error
  return (data ?? []) as AvailableClient[]
}

export async function getWorkspaces(): Promise<Workspace[]> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []

  const { data } = await supabase
    .from('workspaces')
    .select('*')
    .eq('freelancer_id', user.id)
    .order('created_at', { ascending: true })

  return (data ?? []) as Workspace[]
}

export async function getActiveWorkspace(): Promise<Workspace | null> {
  const [workspaces, activeId] = await Promise.all([
    getWorkspaces(),
    getActiveWorkspaceId(),
  ])
  return workspaces.find((w) => w.id === activeId) ?? workspaces[0] ?? null
}

export async function getWorkspaceMembers(workspaceId: string): Promise<AppUser[]> {
  const supabase = await createClient()

  const { data: members, error: membersError } = await supabase
    .from('workspace_members')
    .select('client_id')
    .eq('workspace_id', workspaceId)

  if (membersError) throw membersError
  if (!members || members.length === 0) return []

  const clientIds = members.map((m) => m.client_id)

  const { data: users, error: usersError } = await supabase
    .from('users')
    .select('*')
    .in('id', clientIds)

  if (usersError) throw usersError

  return (users ?? []) as AppUser[]
}

export async function getClientWorkspace(): Promise<Workspace | null> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  const { data: member, error: memberError } = await supabase
    .from('workspace_members')
    .select('workspace_id')
    .eq('client_id', user.id)
    .single()

  if (memberError && memberError.code !== 'PGRST116') throw memberError
  if (!member) return null

  const { data: workspace, error: wsError } = await supabase
    .from('workspaces')
    .select('*')
    .eq('id', member.workspace_id)
    .single()

  if (wsError) throw wsError

  return (workspace ?? null) as Workspace | null
}
