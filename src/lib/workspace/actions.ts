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
