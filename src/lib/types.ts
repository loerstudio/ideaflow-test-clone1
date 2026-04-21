// src/lib/types.ts
//
// Domain types: hand-curated, stabili.
// Per tipi raw delle tabelle Supabase usa `database.types.ts` (auto-generato).

// ─── Enums dominio ───────────────────────────────────────────────────────────

export type Role = 'freelancer' | 'client'

/**
 * Workflow esteso post (migration 004).
 * Lifecycle:
 *   draft → submitted → (approved | changes_requested | rejected)
 *   approved → scheduled → published
 *   * → failed (errore pubblicazione)
 */
export type PostStatus =
  | 'draft'
  | 'submitted'
  | 'changes_requested'
  | 'approved'
  | 'rejected'
  | 'scheduled'
  | 'published'
  | 'failed'

export type Platform = 'instagram' | 'linkedin' | 'facebook' | 'tiktok' | 'x'
export type ApprovalStatus = 'pending' | 'approved' | 'rejected'
export type IdeaStatus = 'pending' | 'approved' | 'rejected'
export type SlotStatus = 'proposed' | 'confirmed' | 'cancelled'

export type MediaKind = 'image' | 'video'
export type MediaProcessingStatus = 'pending' | 'processing' | 'ready' | 'failed'
export type MediaJobType = 'compress' | 'thumbnail' | 'exif_strip' | 'probe'
export type MediaJobStatus = 'pending' | 'running' | 'done' | 'failed'

// ─── Entità ──────────────────────────────────────────────────────────────────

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
  submitted_at: string | null
  approved_at: string | null
  published_at: string | null
  publish_error: string | null
  created_at: string
  updated_at: string
}

export interface PostVersion {
  id: string
  post_id: string
  platform: Platform
  caption: string
  /** @deprecated Usa `media` (join via post_version_media). Mantenuto per backward compat con codice pre-004. */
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
  /** ISO date (yyyy-mm-dd) or null. Null = backlog only (not on calendar). Added in migration 011. */
  deadline: string | null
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

// ─── Media (migration 004) ───────────────────────────────────────────────────

export interface MediaAsset {
  id: string
  workspace_id: string
  uploaded_by_id: string
  kind: MediaKind
  mime_type: string
  storage_path: string
  thumbnail_path: string | null
  file_size_bytes: number
  width: number | null
  height: number | null
  /** Solo per video. Numeric in DB → number in JS, può perdere precisione oltre 2^53; OK per durate video. */
  duration_seconds: number | null
  exif_stripped: boolean
  processing_status: MediaProcessingStatus
  processing_error: string | null
  retention_until: string | null
  deleted_at: string | null
  created_at: string
  updated_at: string
}

export interface PostVersionMediaLink {
  post_version_id: string
  media_id: string
  sort_order: number
  created_at: string
}

export interface MediaProcessingJob {
  id: string
  media_id: string
  job_type: MediaJobType
  status: MediaJobStatus
  attempts: number
  max_attempts: number
  payload: Record<string, unknown> | null
  result: Record<string, unknown> | null
  last_error: string | null
  scheduled_at: string
  started_at: string | null
  completed_at: string | null
  created_at: string
}

// ─── Aggregati / view-model ──────────────────────────────────────────────────

export interface PostVersionWithMedia extends PostVersion {
  media: MediaAsset[]
}

export interface PostWithVersions extends Post {
  post_versions: PostVersion[]
  post_approvals: PostApproval[]
}

export interface PostWithMedia extends Post {
  post_versions: PostVersionWithMedia[]
  post_approvals: PostApproval[]
}

// ─── Costanti utili (validazione lato app) ───────────────────────────────────

export const MEDIA_LIMITS = {
  /** Hard cap server: vedi storage.buckets.file_size_limit in 004. */
  MAX_FILE_BYTES: 524_288_000, // 500 MB
  IMAGE_MAX_BYTES: 50 * 1024 * 1024, // 50 MB
  VIDEO_MAX_BYTES: 500 * 1024 * 1024, // 500 MB
  /** Reels/Shorts/TikTok hard cap (warning, non blocco). */
  REELS_MAX_SECONDS: 90,
  ALLOWED_IMAGE_MIMES: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'] as const,
  ALLOWED_VIDEO_MIMES: ['video/mp4', 'video/quicktime', 'video/webm'] as const,
} as const

export const POST_STATUS_TERMINAL: ReadonlySet<PostStatus> = new Set(['rejected', 'published'])

/** Transizioni valide tra stati post. Usata per validazione applicativa. */
export const POST_STATUS_TRANSITIONS: Readonly<Record<PostStatus, ReadonlyArray<PostStatus>>> = {
  draft: ['submitted'],
  submitted: ['changes_requested', 'approved', 'rejected'],
  changes_requested: ['draft', 'submitted'],
  approved: ['scheduled', 'published'],
  scheduled: ['published', 'failed', 'approved'],
  published: [],
  rejected: [],
  failed: ['scheduled', 'approved'],
}

// ─── Workspace invitations (migration 012) ───────────────────────────────────

export interface WorkspaceInvitation {
  id: string
  token: string
  email: string
  workspace_id: string
  invited_by_id: string
  expires_at: string
  used_at: string | null
  used_by_id: string | null
  created_at: string
}

/** Aggregated row for "pending invitations" list on /clients. */
export interface PendingInvitation {
  id: string
  email: string
  expires_at: string
  created_at: string
  /** Fully qualified registration URL to share with the invitee. */
  url: string
}

/** Preview returned by `preview_invitation(token)` for unauthenticated UI. */
export interface InvitationPreview {
  workspace_id: string
  workspace_name: string
  email: string
  expires_at: string
  used: boolean
}

// ─── Calendar (Sprint 1) ─────────────────────────────────────────────────────

export type CalendarEntityType = 'post' | 'appointment' | 'idea'

export interface CalendarEventBase {
  id: string
  type: CalendarEntityType
  /** ISO yyyy-mm-dd, used to bucket events into day cells. */
  date: string
  title: string
  /** Canonical navigation target for click-through. */
  href: string
}

export interface CalendarPostEvent extends CalendarEventBase {
  type: 'post'
  status: PostStatus
}

export interface CalendarAppointmentEvent extends CalendarEventBase {
  type: 'appointment'
  /** HH:mm local time derived from appointment_slots.datetime. */
  time: string
  duration_minutes: number
  location: string | null
  slotStatus: SlotStatus
}

export interface CalendarIdeaEvent extends CalendarEventBase {
  type: 'idea'
}

export type CalendarEvent =
  | CalendarPostEvent
  | CalendarAppointmentEvent
  | CalendarIdeaEvent
