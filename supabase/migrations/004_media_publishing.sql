-- supabase/migrations/004_media_publishing.sql
-- Aggiunge: media assets, processing job queue, soft-delete, retention,
-- workflow approvazione esteso, storage bucket "media" + policy.

-- ─── Enums ───────────────────────────────────────────────────────────────────

create type public.media_kind        as enum ('image', 'video');
create type public.media_proc_status as enum ('pending', 'processing', 'ready', 'failed');
create type public.media_job_type    as enum ('compress', 'thumbnail', 'exif_strip', 'probe');
create type public.media_job_status  as enum ('pending', 'running', 'done', 'failed');

-- ─── posts: estensione workflow ──────────────────────────────────────────────
-- Stati prima: draft, ready, published, rejected
-- Stati dopo:  draft, submitted, changes_requested, approved,
--              rejected, scheduled, published, failed

-- Migra i dati legacy PRIMA di stringere il constraint.
update public.posts set status = 'submitted' where status = 'ready';

alter table public.posts drop constraint posts_status_check;
alter table public.posts add constraint posts_status_check
  check (status in (
    'draft',
    'submitted', 'changes_requested',
    'approved', 'rejected',
    'scheduled', 'published', 'failed'
  ));

alter table public.posts add column submitted_at timestamptz null;
alter table public.posts add column approved_at  timestamptz null;
alter table public.posts add column published_at timestamptz null;
alter table public.posts add column publish_error text null;

create index on public.posts (status) where status in ('submitted', 'scheduled');

-- ─── media_assets ────────────────────────────────────────────────────────────

create table public.media_assets (
  id                 uuid primary key default gen_random_uuid(),
  workspace_id       uuid not null references public.workspaces(id) on delete cascade,
  uploaded_by_id     uuid not null references auth.users(id),

  kind               public.media_kind not null,
  mime_type          text not null,

  storage_path       text not null,                 -- {workspace_id}/{media_id}.{ext}
  thumbnail_path     text null,                     -- {workspace_id}/{media_id}_thumb.jpg

  file_size_bytes    bigint not null check (file_size_bytes >= 0),
  width              int null check (width is null or width > 0),
  height             int null check (height is null or height > 0),
  duration_seconds   numeric(8,3) null check (duration_seconds is null or duration_seconds >= 0),

  exif_stripped      boolean not null default false,
  processing_status  public.media_proc_status not null default 'pending',
  processing_error   text null,

  retention_until    timestamptz null,              -- null = mai cancellare auto
  deleted_at         timestamptz null,              -- soft delete

  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),

  constraint media_assets_storage_path_unique unique (storage_path),
  constraint media_assets_video_has_duration
    check (kind <> 'video' or duration_seconds is not null)
);

create index on public.media_assets (workspace_id, created_at desc) where deleted_at is null;
create index on public.media_assets (processing_status) where processing_status in ('pending', 'processing', 'failed');
create index on public.media_assets (retention_until) where retention_until is not null and deleted_at is null;
create index on public.media_assets (deleted_at) where deleted_at is not null;

alter table public.media_assets enable row level security;

create policy "media_assets_freelancer_all" on public.media_assets
  for all to authenticated
  using (
    exists (
      select 1 from public.workspaces w
      where w.id = media_assets.workspace_id and w.freelancer_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.workspaces w
      where w.id = media_assets.workspace_id and w.freelancer_id = auth.uid()
    )
  );

create policy "media_assets_client_select" on public.media_assets
  for select to authenticated
  using (
    deleted_at is null
    and exists (
      select 1 from public.workspace_members wm
      where wm.workspace_id = media_assets.workspace_id and wm.client_id = auth.uid()
    )
  );

-- ─── post_version_media (join: ordinato, per piattaforma) ────────────────────

create table public.post_version_media (
  post_version_id uuid not null references public.post_versions(id) on delete cascade,
  media_id        uuid not null references public.media_assets(id) on delete restrict,
  sort_order      int not null default 0,
  created_at      timestamptz not null default now(),
  primary key (post_version_id, media_id)
);

create index on public.post_version_media (post_version_id, sort_order);
create index on public.post_version_media (media_id);

alter table public.post_version_media enable row level security;

create policy "pvm_freelancer_all" on public.post_version_media
  for all to authenticated
  using (
    exists (
      select 1 from public.post_versions pv
      join public.posts p       on p.id = pv.post_id
      join public.workspaces w  on w.id = p.workspace_id
      where pv.id = post_version_media.post_version_id and w.freelancer_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.post_versions pv
      join public.posts p       on p.id = pv.post_id
      join public.workspaces w  on w.id = p.workspace_id
      where pv.id = post_version_media.post_version_id and w.freelancer_id = auth.uid()
    )
  );

create policy "pvm_client_select" on public.post_version_media
  for select to authenticated
  using (
    exists (
      select 1 from public.post_versions pv
      join public.posts p              on p.id = pv.post_id
      join public.workspace_members wm on wm.workspace_id = p.workspace_id
      where pv.id = post_version_media.post_version_id and wm.client_id = auth.uid()
    )
  );

-- ─── media_processing_jobs (queue) ───────────────────────────────────────────

create table public.media_processing_jobs (
  id            uuid primary key default gen_random_uuid(),
  media_id      uuid not null references public.media_assets(id) on delete cascade,
  job_type      public.media_job_type   not null,
  status        public.media_job_status not null default 'pending',
  attempts      int  not null default 0 check (attempts >= 0),
  max_attempts  int  not null default 3 check (max_attempts > 0),
  payload       jsonb null,
  result        jsonb null,
  last_error    text null,
  scheduled_at  timestamptz not null default now(),
  started_at    timestamptz null,
  completed_at  timestamptz null,
  created_at    timestamptz not null default now()
);

create index on public.media_processing_jobs (status, scheduled_at) where status in ('pending', 'running');
create index on public.media_processing_jobs (media_id, job_type);

alter table public.media_processing_jobs enable row level security;

-- Solo freelancer del workspace vede i job dei propri media.
-- Worker backend usa service_role e bypassa RLS.
create policy "media_jobs_freelancer_select" on public.media_processing_jobs
  for select to authenticated
  using (
    exists (
      select 1 from public.media_assets m
      join public.workspaces w on w.id = m.workspace_id
      where m.id = media_processing_jobs.media_id and w.freelancer_id = auth.uid()
    )
  );

-- ─── Storage bucket "media" ──────────────────────────────────────────────────

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media',
  'media',
  false,
  524288000,                          -- 500 MB hard limit per file (validate in app per Reels < 90s, etc.)
  array[
    'image/jpeg', 'image/png', 'image/webp', 'image/gif',
    'video/mp4', 'video/quicktime', 'video/webm'
  ]
)
on conflict (id) do nothing;

-- Path convention: {workspace_id}/...
-- Helper: estrae il primo segmento del path come uuid del workspace.
create or replace function public.media_workspace_from_path(p text)
returns uuid
language sql immutable as $$
  select nullif(split_part(p, '/', 1), '')::uuid;
$$;

-- Storage policy: freelancer del workspace può tutto sui suoi file.
create policy "media_storage_freelancer_all" on storage.objects
  for all to authenticated
  using (
    bucket_id = 'media'
    and exists (
      select 1 from public.workspaces w
      where w.id = public.media_workspace_from_path(name)
        and w.freelancer_id = auth.uid()
    )
  )
  with check (
    bucket_id = 'media'
    and exists (
      select 1 from public.workspaces w
      where w.id = public.media_workspace_from_path(name)
        and w.freelancer_id = auth.uid()
    )
  );

-- Storage policy: cliente legge solo file di workspace di cui è membro.
create policy "media_storage_client_select" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'media'
    and exists (
      select 1 from public.workspace_members wm
      where wm.workspace_id = public.media_workspace_from_path(name)
        and wm.client_id = auth.uid()
    )
  );
