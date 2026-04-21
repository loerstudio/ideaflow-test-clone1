-- supabase/migrations/011_ideas_deadline.sql
--
-- Adds an optional deadline date to video_ideas so ideas can appear on
-- the calendar. Nullable: ideas without a deadline stay in backlog and
-- do NOT show up on the calendar. See calendar Sprint 1 spec.

alter table public.video_ideas
  add column if not exists deadline date null;

comment on column public.video_ideas.deadline is
  'Optional date when the idea should be reviewed or becomes actionable. Ideas with deadline = null are backlog only and do not appear on the calendar.';

-- Partial index: only rows with a deadline are indexed (most ideas are
-- null). Query pattern is "give me ideas with deadline in month range
-- for this workspace".
create index if not exists video_ideas_deadline_idx
  on public.video_ideas (workspace_id, deadline)
  where deadline is not null;
