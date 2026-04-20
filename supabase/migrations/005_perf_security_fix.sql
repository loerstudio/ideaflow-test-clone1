-- supabase/migrations/005_perf_security_fix.sql
-- Fix dei warning advisor introdotti da 004:
--   1. search_path immutabile su media_workspace_from_path
--   2. index su FK media_assets.uploaded_by_id
--   3. policy mie con (select auth.uid()) per evitare re-eval per riga

-- ─── 1. Function: search_path lockdown ───────────────────────────────────────

create or replace function public.media_workspace_from_path(p text)
returns uuid
language sql
immutable
set search_path = ''
as $$
  select nullif(split_part(p, '/', 1), '')::uuid;
$$;

-- ─── 2. FK index ─────────────────────────────────────────────────────────────

create index if not exists media_assets_uploaded_by_id_idx
  on public.media_assets (uploaded_by_id);

-- ─── 3. Policy rewrite: (select auth.uid()) ──────────────────────────────────
-- Drop + Recreate (Postgres non supporta ALTER POLICY ... USING).

-- media_assets
drop policy "media_assets_freelancer_all"  on public.media_assets;
drop policy "media_assets_client_select"   on public.media_assets;

create policy "media_assets_freelancer_all" on public.media_assets
  for all to authenticated
  using (
    exists (
      select 1 from public.workspaces w
      where w.id = media_assets.workspace_id and w.freelancer_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.workspaces w
      where w.id = media_assets.workspace_id and w.freelancer_id = (select auth.uid())
    )
  );

create policy "media_assets_client_select" on public.media_assets
  for select to authenticated
  using (
    deleted_at is null
    and exists (
      select 1 from public.workspace_members wm
      where wm.workspace_id = media_assets.workspace_id and wm.client_id = (select auth.uid())
    )
  );

-- post_version_media
drop policy "pvm_freelancer_all" on public.post_version_media;
drop policy "pvm_client_select"  on public.post_version_media;

create policy "pvm_freelancer_all" on public.post_version_media
  for all to authenticated
  using (
    exists (
      select 1 from public.post_versions pv
      join public.posts p       on p.id = pv.post_id
      join public.workspaces w  on w.id = p.workspace_id
      where pv.id = post_version_media.post_version_id and w.freelancer_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.post_versions pv
      join public.posts p       on p.id = pv.post_id
      join public.workspaces w  on w.id = p.workspace_id
      where pv.id = post_version_media.post_version_id and w.freelancer_id = (select auth.uid())
    )
  );

create policy "pvm_client_select" on public.post_version_media
  for select to authenticated
  using (
    exists (
      select 1 from public.post_versions pv
      join public.posts p              on p.id = pv.post_id
      join public.workspace_members wm on wm.workspace_id = p.workspace_id
      where pv.id = post_version_media.post_version_id and wm.client_id = (select auth.uid())
    )
  );

-- media_processing_jobs
drop policy "media_jobs_freelancer_select" on public.media_processing_jobs;

create policy "media_jobs_freelancer_select" on public.media_processing_jobs
  for select to authenticated
  using (
    exists (
      select 1 from public.media_assets m
      join public.workspaces w on w.id = m.workspace_id
      where m.id = media_processing_jobs.media_id and w.freelancer_id = (select auth.uid())
    )
  );

-- storage.objects (bucket "media")
drop policy "media_storage_freelancer_all"  on storage.objects;
drop policy "media_storage_client_select"   on storage.objects;

create policy "media_storage_freelancer_all" on storage.objects
  for all to authenticated
  using (
    bucket_id = 'media'
    and exists (
      select 1 from public.workspaces w
      where w.id = public.media_workspace_from_path(name)
        and w.freelancer_id = (select auth.uid())
    )
  )
  with check (
    bucket_id = 'media'
    and exists (
      select 1 from public.workspaces w
      where w.id = public.media_workspace_from_path(name)
        and w.freelancer_id = (select auth.uid())
    )
  );

create policy "media_storage_client_select" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'media'
    and exists (
      select 1 from public.workspace_members wm
      where wm.workspace_id = public.media_workspace_from_path(name)
        and wm.client_id = (select auth.uid())
    )
  );
