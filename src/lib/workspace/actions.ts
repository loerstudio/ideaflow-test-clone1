// src/lib/workspace/actions.ts
'use server'

import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import type { Workspace } from '@/lib/types'

const KEY = 'active_workspace'
const COOKIE_OPTIONS = {
  path: '/',
  httpOnly: true,
  sameSite: 'lax' as const,
  maxAge: 60 * 60 * 24 * 30, // 30 giorni
}

export async function createWorkspace(name: string): Promise<void> {
  if (!name.trim()) throw new Error('Nome richiesto')

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Non autenticato')

  const { data, error } = await supabase
    .from('workspaces')
    .insert({ name: name.trim(), freelancer_id: user.id })
    .select()
    .single()

  if (error) throw error

  const cookieStore = await cookies()
  cookieStore.set(KEY, (data as Workspace).id, COOKIE_OPTIONS)
  revalidatePath('/', 'layout')
}

export async function switchWorkspace(id: string): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.set(KEY, id, COOKIE_OPTIONS)
  revalidatePath('/', 'layout')
}

export async function assignClient(workspaceId: string, email: string): Promise<void> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Non autenticato')

  // Lookup via RPC SECURITY DEFINER (bypassa RLS users_own, espone solo id+role).
  const { data: rpcRows, error: rpcError } = await supabase.rpc('find_user_by_email', {
    p_email: email,
  })
  if (rpcError) throw rpcError

  const targetUser = Array.isArray(rpcRows) ? rpcRows[0] : null
  if (!targetUser) throw new Error('Nessun utente trovato con questa email')
  if (targetUser.role !== 'client') throw new Error("L'utente non è registrato come cliente")

  const { error } = await supabase
    .from('workspace_members')
    .insert({ workspace_id: workspaceId, client_id: targetUser.id })

  if (error) {
    if (error.code === '23505') throw new Error('Cliente già associato a questo workspace')
    throw error
  }

  revalidatePath('/clients')
}

export async function addClientToWorkspace(workspaceId: string, clientId: string): Promise<void> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Non autenticato')

  const { error } = await supabase
    .from('workspace_members')
    .insert({ workspace_id: workspaceId, client_id: clientId })

  if (error) {
    if (error.code === '23505') throw new Error('Cliente già associato')
    throw error
  }

  revalidatePath('/clients')
}

export async function removeClient(workspaceId: string, clientId: string): Promise<void> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Non autenticato')

  const { error } = await supabase
    .from('workspace_members')
    .delete()
    .eq('workspace_id', workspaceId)
    .eq('client_id', clientId)

  if (error) throw error
  revalidatePath('/clients')
}
