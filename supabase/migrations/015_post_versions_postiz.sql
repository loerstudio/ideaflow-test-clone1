-- supabase/migrations/015_post_versions_postiz.sql
--
-- Track Postiz delivery state on each post_version. One post_version maps
-- to exactly one Postiz post (per workspace social_account).
--
-- The relationship to social_account is nullable: a draft / scheduled
-- IdeaFlow post may not have been bound to a specific channel yet (e.g.,
-- still in review with the client).
--
-- `postiz_post_id` is the Postiz response id returned by POST /posts.
-- `postiz_group_id` lets us delete or re-status multi-platform groups
-- atomically via DELETE /posts/group/{group}.
-- `postiz_status` mirrors the post lifecycle on the Postiz side so we
-- don't have to round-trip on every UI render.

alter table public.post_versions
  add column social_account_id uuid
    references public.social_account(id) on delete set null,
  add column postiz_post_id text,
  add column postiz_group_id text,
  add column postiz_status text
    check (
      postiz_status is null
      or postiz_status in (
        'scheduled', 'queued', 'published', 'failed', 'missing'
      )
    ),
  add column postiz_release_id text,
  add column postiz_last_error text,
  add column postiz_published_at timestamptz;

create index post_versions_social_account_id_idx
  on public.post_versions (social_account_id);

create index post_versions_postiz_status_idx
  on public.post_versions (postiz_status)
  where postiz_status is not null;

comment on column public.post_versions.social_account_id is
  'Which connected channel this version is published through.';
comment on column public.post_versions.postiz_post_id is
  'Postiz post id returned by POST /posts. Null until publish has been attempted.';
comment on column public.post_versions.postiz_status is
  'Local mirror of the Postiz post lifecycle. Updated by sync jobs.';
