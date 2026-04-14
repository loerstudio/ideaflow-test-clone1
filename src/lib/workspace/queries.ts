// src/lib/workspace/queries.ts
import { createClient } from '@/lib/supabase/server'
import { getActiveWorkspaceId } from './cookies'
import type { Workspace } from '@/lib/types'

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
