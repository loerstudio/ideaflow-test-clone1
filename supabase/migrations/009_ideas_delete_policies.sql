-- supabase/migrations/009_ideas_delete_policies.sql
--
-- RLS DELETE mancante su video_ideas. Senza policy DELETE → negato di default.
-- Aggiungo:
--   - cliente proprietario cancella la propria idea
--   - freelancer del workspace cancella qualsiasi idea del workspace

create policy "ideas_delete_owner_client" on public.video_ideas
  for delete to authenticated
  using (client_id = (select auth.uid()));

create policy "ideas_delete_workspace_freelancer" on public.video_ideas
  for delete to authenticated
  using (
    exists (
      select 1 from public.workspaces w
      where w.id = video_ideas.workspace_id
        and w.freelancer_id = (select auth.uid())
    )
  );
