-- supabase/migrations/003_collab.sql

-- Enums
create type public.idea_status as enum ('pending', 'approved', 'rejected');
create type public.slot_status as enum ('proposed', 'confirmed', 'cancelled');

-- ─── messages ───────────────────────────────────────────────────────────────

create table public.messages (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  sender_id    uuid not null references auth.users(id),
  content      text not null check (char_length(content) > 0),
  read_at      timestamptz null,
  created_at   timestamptz not null default now()
);

create index on public.messages (workspace_id, created_at desc);
create index on public.messages (workspace_id, read_at) where read_at is null;

alter table public.messages enable row level security;

create policy "messages_select" on public.messages
  for select to authenticated
  using (
    exists (select 1 from public.workspaces where id = messages.workspace_id and freelancer_id = auth.uid())
    or
    exists (select 1 from public.workspace_members where workspace_id = messages.workspace_id and client_id = auth.uid())
  );

create policy "messages_insert" on public.messages
  for insert to authenticated
  with check (
    sender_id = auth.uid()
    and (
      exists (select 1 from public.workspaces where id = workspace_id and freelancer_id = auth.uid())
      or
      exists (select 1 from public.workspace_members where workspace_id = messages.workspace_id and client_id = auth.uid())
    )
  );

create policy "messages_update_read_at" on public.messages
  for update to authenticated
  using (
    sender_id != auth.uid()
    and (
      exists (select 1 from public.workspaces where id = messages.workspace_id and freelancer_id = auth.uid())
      or
      exists (select 1 from public.workspace_members where workspace_id = messages.workspace_id and client_id = auth.uid())
    )
  )
  with check (true);

-- ─── video_ideas ─────────────────────────────────────────────────────────────

create table public.video_ideas (
  id              uuid primary key default gen_random_uuid(),
  workspace_id    uuid not null references public.workspaces(id) on delete cascade,
  client_id       uuid not null references auth.users(id),
  title           text not null check (char_length(title) > 0),
  description     text not null check (char_length(description) > 0),
  platform        text null check (platform in ('instagram', 'linkedin', 'facebook', 'tiktok', 'x')),
  status          public.idea_status not null default 'pending',
  freelancer_note text null,
  created_at      timestamptz not null default now()
);

create index on public.video_ideas (workspace_id, status, created_at desc);

alter table public.video_ideas enable row level security;

create policy "ideas_select" on public.video_ideas
  for select to authenticated
  using (
    exists (select 1 from public.workspaces where id = video_ideas.workspace_id and freelancer_id = auth.uid())
    or
    exists (select 1 from public.workspace_members where workspace_id = video_ideas.workspace_id and client_id = auth.uid())
  );

create policy "ideas_insert" on public.video_ideas
  for insert to authenticated
  with check (
    client_id = auth.uid()
    and exists (
      select 1 from public.workspace_members
      where workspace_id = video_ideas.workspace_id and client_id = auth.uid()
    )
  );

create policy "ideas_update" on public.video_ideas
  for update to authenticated
  using (
    exists (select 1 from public.workspaces where id = video_ideas.workspace_id and freelancer_id = auth.uid())
  )
  with check (
    exists (select 1 from public.workspaces where id = video_ideas.workspace_id and freelancer_id = auth.uid())
  );

-- ─── appointment_slots ───────────────────────────────────────────────────────

create table public.appointment_slots (
  id               uuid primary key default gen_random_uuid(),
  workspace_id     uuid not null references public.workspaces(id) on delete cascade,
  proposed_by_id   uuid not null references auth.users(id),
  datetime         timestamptz not null,
  duration_minutes int not null default 60,
  location         text null,
  notes            text null,
  status           public.slot_status not null default 'proposed',
  created_at       timestamptz not null default now()
);

create index on public.appointment_slots (workspace_id, datetime asc);

alter table public.appointment_slots enable row level security;

create policy "slots_select" on public.appointment_slots
  for select to authenticated
  using (
    exists (select 1 from public.workspaces where id = appointment_slots.workspace_id and freelancer_id = auth.uid())
    or
    exists (select 1 from public.workspace_members where workspace_id = appointment_slots.workspace_id and client_id = auth.uid())
  );

create policy "slots_insert" on public.appointment_slots
  for insert to authenticated
  with check (
    proposed_by_id = auth.uid()
    and (
      exists (select 1 from public.workspaces where id = workspace_id and freelancer_id = auth.uid())
      or
      exists (select 1 from public.workspace_members where workspace_id = appointment_slots.workspace_id and client_id = auth.uid())
    )
  );

create policy "slots_update" on public.appointment_slots
  for update to authenticated
  using (
    exists (select 1 from public.workspaces where id = appointment_slots.workspace_id and freelancer_id = auth.uid())
    or
    exists (select 1 from public.workspace_members where workspace_id = appointment_slots.workspace_id and client_id = auth.uid())
  )
  with check (true);
