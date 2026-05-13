-- supabase/migrations/014_social_account.sql
--
-- Postiz integration: binds a workspace to one or more connected social
-- accounts exposed via Postiz Public API GET /public/v1/integrations.
--
-- Postiz is the source of truth for the OAuth credentials and platform-
-- specific tokens. We only mirror the integration metadata here so we can
-- (a) let the freelancer choose which account to publish to, and
-- (b) join post_versions → social_account when tracking delivery.
--
-- The `platform` column stores the RAW Postiz identifier (e.g.
-- 'instagram-standalone', 'tiktok', 'linkedin'), not the IdeaFlow short
-- enum used on post_versions ('instagram', 'tiktok', ...). The publishing
-- code maps the two.

create table public.social_account (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  postiz_integration_id text not null,
  platform text not null,
  label text not null,
  profile text,
  picture_url text,
  disabled boolean not null default false,
  connected_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, postiz_integration_id)
);

create index social_account_workspace_id_idx
  on public.social_account (workspace_id);

create index social_account_workspace_platform_idx
  on public.social_account (workspace_id, platform);

-- updated_at maintenance
create or replace function public.social_account_set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger social_account_set_updated_at
  before update on public.social_account
  for each row execute function public.social_account_set_updated_at();

-- RLS: only the freelancer of the workspace can read/write their accounts.
-- Clients (workspace_members) do NOT need to see Postiz integrations.
alter table public.social_account enable row level security;

create policy social_account_freelancer_all
  on public.social_account
  for all
  using (
    workspace_id in (
      select w.id
      from public.workspaces w
      where w.freelancer_id = (select auth.uid())
    )
  )
  with check (
    workspace_id in (
      select w.id
      from public.workspaces w
      where w.freelancer_id = (select auth.uid())
    )
  );

comment on table public.social_account is
  'Mirror of Postiz Public API /integrations. One row per (workspace, connected channel).';
comment on column public.social_account.platform is
  'Raw Postiz identifier (e.g. instagram-standalone, tiktok). Not the IdeaFlow short enum.';
comment on column public.social_account.postiz_integration_id is
  'Stable channel id from Postiz, used as POST /posts body posts[].integration.id.';
