-- supabase/migrations/010_notifications.sql
--
-- Sistema notifiche: tabella + RLS + trigger automatici per eventi chiave.
-- UI: bell dropdown nella TopBar (freelancer e client).

-- ─── Enum tipi notifica ──────────────────────────────────────────────────────

create type public.notification_type as enum (
  'post_submitted',         -- freelancer → cliente (nuovo post da rivedere)
  'post_approved',          -- cliente → freelancer
  'post_changes_requested', -- cliente → freelancer
  'post_rejected',          -- cliente → freelancer
  'idea_submitted',         -- cliente → freelancer
  'idea_approved',          -- freelancer → cliente
  'idea_rejected'           -- freelancer → cliente
);

-- ─── Tabella ─────────────────────────────────────────────────────────────────

create table public.notifications (
  id            uuid primary key default gen_random_uuid(),
  recipient_id  uuid not null references auth.users(id) on delete cascade,
  actor_id      uuid null references auth.users(id) on delete set null,
  type          public.notification_type not null,
  title         text not null,
  body          text null,
  link          text null,                     -- es. /posts/<id>
  workspace_id  uuid null references public.workspaces(id) on delete cascade,
  metadata      jsonb null,
  read_at       timestamptz null,
  created_at    timestamptz not null default now()
);

create index on public.notifications (recipient_id, created_at desc);
create index on public.notifications (recipient_id, read_at) where read_at is null;

-- ─── RLS ─────────────────────────────────────────────────────────────────────

alter table public.notifications enable row level security;

create policy "notifications_select_own" on public.notifications
  for select to authenticated
  using (recipient_id = (select auth.uid()));

create policy "notifications_update_own" on public.notifications
  for update to authenticated
  using (recipient_id = (select auth.uid()))
  with check (recipient_id = (select auth.uid()));

create policy "notifications_delete_own" on public.notifications
  for delete to authenticated
  using (recipient_id = (select auth.uid()));

-- ─── Trigger helpers ─────────────────────────────────────────────────────────
-- Funzioni SECURITY DEFINER per bypassare RLS (insert notifications verso altri).

create or replace function public.notify_post_status_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_freelancer_id uuid;
  v_client_id     uuid;
begin
  -- nothing to do se status non è cambiato
  if (tg_op = 'UPDATE' and old.status is not distinct from new.status) then
    return new;
  end if;

  -- recupera freelancer del workspace
  select w.freelancer_id into v_freelancer_id
  from public.workspaces w where w.id = new.workspace_id;

  -- recupera eventuale cliente del workspace (primo member)
  select wm.client_id into v_client_id
  from public.workspace_members wm
  where wm.workspace_id = new.workspace_id
  limit 1;

  -- Freelancer ha sottomesso → notifica cliente
  if new.status = 'submitted' and v_client_id is not null then
    insert into public.notifications (recipient_id, actor_id, type, title, body, link, workspace_id)
    values (
      v_client_id,
      v_freelancer_id,
      'post_submitted',
      'Nuovo post da approvare',
      new.title,
      '/client/calendar',
      new.workspace_id
    );
  end if;

  -- Cliente ha approvato → notifica freelancer
  if new.status = 'approved' and v_freelancer_id is not null then
    insert into public.notifications (recipient_id, actor_id, type, title, body, link, workspace_id)
    values (
      v_freelancer_id,
      v_client_id,
      'post_approved',
      'Post approvato',
      new.title,
      '/posts/' || new.id,
      new.workspace_id
    );
  end if;

  -- Cliente ha chiesto modifiche
  if new.status = 'changes_requested' and v_freelancer_id is not null then
    insert into public.notifications (recipient_id, actor_id, type, title, body, link, workspace_id)
    values (
      v_freelancer_id,
      v_client_id,
      'post_changes_requested',
      'Modifiche richieste',
      new.title,
      '/posts/' || new.id,
      new.workspace_id
    );
  end if;

  -- Cliente ha rifiutato
  if new.status = 'rejected' and v_freelancer_id is not null then
    insert into public.notifications (recipient_id, actor_id, type, title, body, link, workspace_id)
    values (
      v_freelancer_id,
      v_client_id,
      'post_rejected',
      'Post rifiutato',
      new.title,
      '/posts/' || new.id,
      new.workspace_id
    );
  end if;

  return new;
end;
$$;

drop trigger if exists notify_post_status_change on public.posts;
create trigger notify_post_status_change
  after insert or update of status on public.posts
  for each row execute function public.notify_post_status_change();

-- ─── Trigger idee ────────────────────────────────────────────────────────────

create or replace function public.notify_idea_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_freelancer_id uuid;
begin
  select w.freelancer_id into v_freelancer_id
  from public.workspaces w where w.id = new.workspace_id;

  if (tg_op = 'INSERT') then
    -- Nuova idea dal cliente → notifica freelancer
    if v_freelancer_id is not null then
      insert into public.notifications (recipient_id, actor_id, type, title, body, link, workspace_id)
      values (
        v_freelancer_id,
        new.client_id,
        'idea_submitted',
        'Nuova idea video',
        new.title,
        '/ideas',
        new.workspace_id
      );
    end if;
  elsif (tg_op = 'UPDATE' and old.status is distinct from new.status) then
    -- Freelancer ha revisionato → notifica cliente
    if new.status = 'approved' then
      insert into public.notifications (recipient_id, actor_id, type, title, body, link, workspace_id)
      values (
        new.client_id,
        v_freelancer_id,
        'idea_approved',
        'Idea approvata',
        new.title,
        '/client/ideas',
        new.workspace_id
      );
    elsif new.status = 'rejected' then
      insert into public.notifications (recipient_id, actor_id, type, title, body, link, workspace_id)
      values (
        new.client_id,
        v_freelancer_id,
        'idea_rejected',
        'Idea non accettata',
        new.title,
        '/client/ideas',
        new.workspace_id
      );
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists notify_idea_event on public.video_ideas;
create trigger notify_idea_event
  after insert or update of status on public.video_ideas
  for each row execute function public.notify_idea_event();
