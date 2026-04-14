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
