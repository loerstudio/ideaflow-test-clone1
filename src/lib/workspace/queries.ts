// src/lib/workspace/queries.ts
import { createClient } from '@/lib/supabase/server'
import { getActiveWorkspaceId } from './cookies'
import type { Workspace, AppUser } from '@/lib/types'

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

  const { data: members } = await supabase
    .from('workspace_members')
    .select('client_id')
    .eq('workspace_id', workspaceId)

  if (!members || members.length === 0) return []

  const clientIds = members.map((m) => m.client_id)

  const { data: users } = await supabase
    .from('users')
    .select('*')
    .in('id', clientIds)

  return (users ?? []) as AppUser[]
}

export async function getClientWorkspace(): Promise<Workspace | null> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  const { data: member } = await supabase
    .from('workspace_members')
    .select('workspace_id')
    .eq('client_id', user.id)
    .single()

  if (!member) return null

  const { data: workspace } = await supabase
    .from('workspaces')
    .select('*')
    .eq('id', member.workspace_id)
    .single()

  return (workspace ?? null) as Workspace | null
}
