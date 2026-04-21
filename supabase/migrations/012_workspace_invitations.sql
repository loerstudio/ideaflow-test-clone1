-- supabase/migrations/012_workspace_invitations.sql
--
-- Invitation-token flow: replaces list_available_clients privacy leak.
-- Freelancer generates an invitation for a specific email + workspace;
-- the invitee signs up (or signs in) with that email and consumes the
-- token, which auto-joins them to the workspace. No more global client
-- list exposed to all freelancers.

create table if not exists public.workspace_invitations (
  id uuid primary key default gen_random_uuid(),
  token text not null unique,
  email text not null,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  invited_by_id uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null default (now() + interval '7 days'),
  used_at timestamptz,
  used_by_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

comment on table public.workspace_invitations is
  'Invitations that let a freelancer privately onboard a specific client email into a workspace without exposing the global client list.';
comment on column public.workspace_invitations.token is
  'Opaque random string used in /register?invite=<token>. Unique across all rows.';
comment on column public.workspace_invitations.used_at is
  'Null = still consumable (subject to expires_at). Non-null = already accepted.';

create index if not exists workspace_invitations_workspace_idx
  on public.workspace_invitations (workspace_id, used_at);
create index if not exists workspace_invitations_email_idx
  on public.workspace_invitations (lower(email))
  where used_at is null;

alter table public.workspace_invitations enable row level security;

-- Freelancer who owns the workspace can see + manage their own invitations.
create policy "invitations_owner_select" on public.workspace_invitations
  for select to authenticated
  using (
    exists (
      select 1 from public.workspaces w
      where w.id = workspace_id and w.freelancer_id = auth.uid()
    )
  );

create policy "invitations_owner_insert" on public.workspace_invitations
  for insert to authenticated
  with check (
    invited_by_id = auth.uid()
    and exists (
      select 1 from public.workspaces w
      where w.id = workspace_id and w.freelancer_id = auth.uid()
    )
  );

create policy "invitations_owner_delete" on public.workspace_invitations
  for delete to authenticated
  using (
    exists (
      select 1 from public.workspaces w
      where w.id = workspace_id and w.freelancer_id = auth.uid()
    )
  );

-- Non-owner reads are intentionally blocked. A prospective invitee reads
-- their own invitation through the SECURITY DEFINER RPC below, which
-- restricts the payload to workspace name + email hint.

-- ────────────────────────────────────────────────────────────────────────────
-- Public preview RPC for the /register?invite=<token> landing screen.
-- Returns minimal info so the UI can say "Sei stato invitato a <workspace>"
-- and prefill (lock) the email field. Does NOT require authentication.

create or replace function public.preview_invitation(p_token text)
returns table (
  workspace_id uuid,
  workspace_name text,
  email text,
  expires_at timestamptz,
  used boolean
)
language sql
security definer
stable
set search_path = ''
as $$
  select
    inv.workspace_id,
    w.name as workspace_name,
    inv.email,
    inv.expires_at,
    (inv.used_at is not null) as used
  from public.workspace_invitations inv
  join public.workspaces w on w.id = inv.workspace_id
  where inv.token = p_token
    and inv.expires_at > now()
  limit 1;
$$;

revoke all on function public.preview_invitation(text) from public;
grant execute on function public.preview_invitation(text) to anon, authenticated;

comment on function public.preview_invitation(text) is
  'Public-safe preview of an invitation by token. Hides expired tokens. Callable before sign-in so /register?invite=... can prefill UI.';

-- ────────────────────────────────────────────────────────────────────────────
-- Accept the invitation for the currently authenticated user. Enforces:
--   * token exists and not expired
--   * not already consumed
--   * caller email matches invitation email (case-insensitive)
--   * caller has role=client
-- Side effects:
--   * insert into workspace_members (idempotent)
--   * mark invitation used_at + used_by_id
-- Returns the workspace_id on success.

create or replace function public.accept_invitation(p_token text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller_id uuid := auth.uid();
  v_caller_email text;
  v_caller_role text;
  v_inv record;
begin
  if v_caller_id is null then
    raise exception 'AUTH_REQUIRED' using errcode = '28000';
  end if;

  select email, role into v_caller_email, v_caller_role
  from public.users
  where id = v_caller_id;

  if v_caller_role is distinct from 'client' then
    raise exception 'NOT_A_CLIENT' using errcode = '42501';
  end if;

  select *
  into v_inv
  from public.workspace_invitations
  where token = p_token
    and expires_at > now()
    and used_at is null
  limit 1;

  if v_inv.id is null then
    raise exception 'INVITATION_INVALID_OR_EXPIRED' using errcode = '22023';
  end if;

  if lower(v_inv.email) <> lower(coalesce(v_caller_email, '')) then
    raise exception 'EMAIL_MISMATCH' using errcode = '42501';
  end if;

  -- Idempotent join. If the membership already exists we still proceed to
  -- mark the invitation used so repeat calls don't leave a dangling token.
  insert into public.workspace_members (workspace_id, client_id)
  values (v_inv.workspace_id, v_caller_id)
  on conflict do nothing;

  update public.workspace_invitations
  set used_at = now(),
      used_by_id = v_caller_id
  where id = v_inv.id;

  return v_inv.workspace_id;
end;
$$;

revoke all on function public.accept_invitation(text) from public, anon;
grant execute on function public.accept_invitation(text) to authenticated;

comment on function public.accept_invitation(text) is
  'Consume an invitation token for the calling user. Validates email + role, joins the workspace, marks the token used.';
