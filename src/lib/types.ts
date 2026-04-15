// src/lib/types.ts

export type Role = 'freelancer' | 'client'
export type PostStatus = 'draft' | 'ready' | 'published' | 'rejected'
export type Platform = 'instagram' | 'linkedin' | 'facebook' | 'tiktok' | 'x'
export type ApprovalStatus = 'pending' | 'approved' | 'rejected'

export interface AppUser {
  id: string
  email: string
  role: Role
  created_at: string
}

export interface Workspace {
  id: string
  name: string
  freelancer_id: string
  created_at: string
}

export interface Post {
  id: string
  workspace_id: string
  title: string
  status: PostStatus
  scheduled_at: string | null
  created_at: string
  updated_at: string
}

export interface PostVersion {
  id: string
  post_id: string
  platform: Platform
  caption: string
  media_urls: string[]
  hashtags: string[]
  updated_at: string
}

export interface PostApproval {
  id: string
  post_id: string
  client_id: string
  status: ApprovalStatus
  comment: string | null
  created_at: string
  updated_at: string
}

export interface PostWithVersions extends Post {
  post_versions: PostVersion[]
  post_approvals: PostApproval[]
}

export type IdeaStatus = 'pending' | 'approved' | 'rejected'
export type SlotStatus = 'proposed' | 'confirmed' | 'cancelled'

export interface Message {
  id: string
  workspace_id: string
  sender_id: string
  content: string
  read_at: string | null
  created_at: string
}

export interface VideoIdea {
  id: string
  workspace_id: string
  client_id: string
  title: string
  description: string
  platform: Platform | null
  status: IdeaStatus
  freelancer_note: string | null
  created_at: string
}

export interface AppointmentSlot {
  id: string
  workspace_id: string
  proposed_by_id: string
  datetime: string
  duration_minutes: number
  location: string | null
  notes: string | null
  status: SlotStatus
  created_at: string
}
