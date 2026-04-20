// src/lib/notifications/queries.ts
import { createClient } from '@/lib/supabase/server'

export type NotificationType =
  | 'post_submitted'
  | 'post_approved'
  | 'post_changes_requested'
  | 'post_rejected'
  | 'idea_submitted'
  | 'idea_approved'
  | 'idea_rejected'

export interface Notification {
  id: string
  recipient_id: string
  actor_id: string | null
  type: NotificationType
  title: string
  body: string | null
  link: string | null
  workspace_id: string | null
  metadata: Record<string, unknown> | null
  read_at: string | null
  created_at: string
}

/** Ultime N notifiche per il viewer autenticato. */
export async function getNotifications(limit = 20): Promise<Notification[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('notifications')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit)
  return (data ?? []) as Notification[]
}

export async function getUnreadNotificationsCount(): Promise<number> {
  const supabase = await createClient()
  const { count } = await supabase
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .is('read_at', null)
  return count ?? 0
}
