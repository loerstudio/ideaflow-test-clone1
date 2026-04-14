-- supabase/migrations/001_schema.sql

-- Extensions

-- Users (specchio di auth.users con ruolo)
create table public.users (
  id         uuid references auth.users(id) on delete cascade primary key,
  email      text not null,
  role       text not null check (role in ('freelancer', 'client')),
  created_at timestamptz not null default now()
);

-- Workspace (appartiene a un freelancer)
create table public.workspaces (
  id             uuid primary key default gen_random_uuid(),
  name           text not null,
  freelancer_id  uuid not null references public.users(id) on delete cascade,
  created_at     timestamptz not null default now()
);

-- Membri workspace (cliente ↔ workspace)
create table public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  client_id    uuid not null references public.users(id) on delete cascade,
  joined_at    timestamptz not null default now(),
  primary key (workspace_id, client_id)
);

-- Post
create table public.posts (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  title        text not null,
  status       text not null default 'draft'
               check (status in ('draft', 'ready', 'published', 'rejected')),
  scheduled_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- Versioni post (una per piattaforma per post)
create table public.post_versions (
  id         uuid primary key default gen_random_uuid(),
  post_id    uuid not null references public.posts(id) on delete cascade,
  platform   text not null check (platform in ('instagram', 'linkedin', 'facebook', 'tiktok', 'x')),
  caption    text not null default '',
  media_urls text[] not null default '{}',
  hashtags   text[] not null default '{}',
  updated_at timestamptz not null default now(),
  unique (post_id, platform)
);

-- Approvazioni post
create table public.post_approvals (
  id         uuid primary key default gen_random_uuid(),
  post_id    uuid not null references public.posts(id) on delete cascade,
  client_id  uuid not null references public.users(id) on delete cascade,
  status     text not null default 'pending'
             check (status in ('pending', 'approved', 'rejected')),
  comment    text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (post_id, client_id)
);

-- Performance indexes
create index on public.workspaces (freelancer_id);
create index on public.posts (workspace_id);
create index on public.post_approvals (client_id);
