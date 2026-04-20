-- supabase/migrations/008_users_freelancer_read_members.sql
--
-- Fix: con sola policy `users_own`, il freelancer NON può leggere le righe
-- di public.users dei propri client (anche se associati ai suoi workspace).
-- Conseguenza: /clients non mostra il nome/email del cliente appena associato.
--
-- Policy granulare: un freelancer può SELECT i client che sono membri di
-- almeno uno dei suoi workspace.

create policy "users_freelancer_read_members" on public.users
  for select to authenticated
  using (
    exists (
      select 1
      from public.workspace_members wm
      join public.workspaces w on w.id = wm.workspace_id
      where wm.client_id = users.id
        and w.freelancer_id = (select auth.uid())
    )
  );
