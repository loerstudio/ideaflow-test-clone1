-- supabase/migrations/002_rls.sql

-- Abilita RLS su tutte le tabelle
alter table public.users enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.posts enable row level security;
alter table public.post_versions enable row level security;
alter table public.post_approvals enable row level security;

-- users: ogni utente vede solo sé stesso
create policy "users_own" on public.users
  for all to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- workspaces: freelancer gestisce i propri; cliente legge il suo
create policy "workspaces_freelancer_all" on public.workspaces
  for all to authenticated
  using (freelancer_id = auth.uid())
  with check (freelancer_id = auth.uid());

create policy "workspaces_client_select" on public.workspaces
  for select to authenticated
  using (
    exists (
      select 1 from public.workspace_members
      where workspace_id = workspaces.id
        and client_id = auth.uid()
    )
  );

-- workspace_members: freelancer gestisce; cliente legge i propri
create policy "workspace_members_freelancer_all" on public.workspace_members
  for all to authenticated
  using (
    exists (
      select 1 from public.workspaces
      where id = workspace_id
        and freelancer_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.workspaces
      where id = workspace_id
        and freelancer_id = auth.uid()
    )
  );

create policy "workspace_members_client_select" on public.workspace_members
  for select to authenticated
  using (client_id = auth.uid());

-- posts: freelancer gestisce i propri workspace; cliente legge dal suo workspace
create policy "posts_freelancer_all" on public.posts
  for all to authenticated
  using (
    exists (
      select 1 from public.workspaces
      where id = posts.workspace_id
        and freelancer_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.workspaces
      where id = posts.workspace_id
        and freelancer_id = auth.uid()
    )
  );

create policy "posts_client_select" on public.posts
  for select to authenticated
  using (
    exists (
      select 1 from public.workspace_members
      where workspace_id = posts.workspace_id
        and client_id = auth.uid()
    )
  );

-- post_versions: stesso accesso dei post
create policy "post_versions_freelancer_all" on public.post_versions
  for all to authenticated
  using (
    exists (
      select 1 from public.posts p
      join public.workspaces w on w.id = p.workspace_id
      where p.id = post_versions.post_id
        and w.freelancer_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.posts p
      join public.workspaces w on w.id = p.workspace_id
      where p.id = post_versions.post_id
        and w.freelancer_id = auth.uid()
    )
  );

create policy "post_versions_client_select" on public.post_versions
  for select to authenticated
  using (
    exists (
      select 1 from public.posts p
      join public.workspace_members wm on wm.workspace_id = p.workspace_id
      where p.id = post_versions.post_id
        and wm.client_id = auth.uid()
    )
  );

-- post_approvals: freelancer legge; cliente gestisce le proprie
create policy "post_approvals_freelancer_select" on public.post_approvals
  for select to authenticated
  using (
    exists (
      select 1 from public.posts p
      join public.workspaces w on w.id = p.workspace_id
      where p.id = post_approvals.post_id
        and w.freelancer_id = auth.uid()
    )
  );

create policy "post_approvals_client_all" on public.post_approvals
  for all to authenticated
  using (client_id = auth.uid())
  with check (
    client_id = auth.uid()
    and exists (
      select 1 from public.posts p
      join public.workspace_members wm on wm.workspace_id = p.workspace_id
      where p.id = post_approvals.post_id
        and wm.client_id = auth.uid()
    )
  );
