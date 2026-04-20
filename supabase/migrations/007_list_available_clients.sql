-- supabase/migrations/007_list_available_clients.sql
--
-- RPC sicura: elenca client NON ancora associati a un dato workspace.
-- Usata da /clients per UX click-to-add senza digitare email.
--
-- SECURITY DEFINER bypassa RLS users_own (ogni user vede solo se stesso).
-- Espone id + email + created_at, solo per role='client'. Sentinel per tutti
-- i freelancer autenticati. Trade-off privacy accettabile per MVP.
-- In production: ridurre a soli client invitati dal freelancer via tabella
-- invitations.

create or replace function public.list_available_clients(p_workspace_id uuid)
returns table (id uuid, email text, created_at timestamptz)
language sql
security definer
stable
set search_path = ''
as $$
  select u.id, u.email, u.created_at
  from public.users u
  where u.role = 'client'
    and not exists (
      select 1 from public.workspace_members wm
      where wm.workspace_id = p_workspace_id
        and wm.client_id = u.id
    )
  order by u.created_at desc;
$$;

revoke all on function public.list_available_clients(uuid) from public, anon;
grant execute on function public.list_available_clients(uuid) to authenticated;

comment on function public.list_available_clients(uuid) is
  'Elenco client non ancora associati al workspace. Security definer. MVP, no check ownership workspace.';
