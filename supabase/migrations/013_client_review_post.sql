-- supabase/migrations/013_client_review_post.sql
--
-- Bug fix: client approval was not persisting.
--
-- Cause: the client-side server action did two things:
--   (1) upsert post_approvals with the decision, and
--   (2) update posts.status accordingly.
--
-- Step 1 succeeded (post_approvals has its own RLS letting the client write
-- their own row). Step 2 silently did nothing: the posts table only has an
-- ALL policy for the workspace freelancer, so the client's UPDATE matched
-- zero rows and returned { data: [], error: null }. The UI showed the
-- decision briefly from the approvals row and then snapped back.
--
-- Fix: one SECURITY DEFINER RPC that encapsulates both writes with an
-- explicit authorization check, so client members can drive the post
-- lifecycle without needing a broad UPDATE policy on posts.

create or replace function public.client_review_post(
  p_post_id uuid,
  p_decision text,
  p_comment text default null
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller_id uuid := auth.uid();
  v_caller_role text;
  v_post record;
  v_is_member boolean;
  v_new_status text;
  v_approval_status text;
begin
  if v_caller_id is null then
    raise exception 'AUTH_REQUIRED' using errcode = '28000';
  end if;

  if p_decision not in ('approve', 'changes', 'reject') then
    raise exception 'INVALID_DECISION' using errcode = '22023';
  end if;

  if p_decision in ('changes', 'reject') and p_decision = 'changes'
     and (p_comment is null or length(trim(p_comment)) = 0) then
    raise exception 'COMMENT_REQUIRED' using errcode = '22023';
  end if;

  select email, role into v_caller_role
  from public.users
  where id = v_caller_id;

  -- role check is looked up as email, role pair; keep the role part only.
  select role into v_caller_role from public.users where id = v_caller_id;

  if v_caller_role is distinct from 'client' then
    raise exception 'NOT_A_CLIENT' using errcode = '42501';
  end if;

  select id, workspace_id, status
  into v_post
  from public.posts
  where id = p_post_id;

  if v_post.id is null then
    raise exception 'POST_NOT_FOUND' using errcode = '22023';
  end if;

  if v_post.status not in ('submitted', 'changes_requested') then
    raise exception 'POST_NOT_REVIEWABLE' using errcode = '22023';
  end if;

  select exists (
    select 1 from public.workspace_members
    where workspace_id = v_post.workspace_id
      and client_id = v_caller_id
  )
  into v_is_member;

  if not v_is_member then
    raise exception 'NOT_WORKSPACE_MEMBER' using errcode = '42501';
  end if;

  -- Map decision to target statuses.
  if p_decision = 'approve' then
    v_new_status := 'approved';
    v_approval_status := 'approved';
  elsif p_decision = 'changes' then
    v_new_status := 'changes_requested';
    v_approval_status := 'rejected';
  else
    v_new_status := 'rejected';
    v_approval_status := 'rejected';
  end if;

  -- Record the client's decision.
  insert into public.post_approvals (post_id, client_id, status, comment, updated_at)
  values (p_post_id, v_caller_id, v_approval_status,
          case when p_comment is null or length(trim(p_comment)) = 0 then null else trim(p_comment) end,
          now())
  on conflict (post_id, client_id) do update
    set status = excluded.status,
        comment = excluded.comment,
        updated_at = excluded.updated_at;

  -- Advance the post lifecycle. Only set approved_at on approval.
  update public.posts
  set status = v_new_status,
      approved_at = case when v_new_status = 'approved' then now() else approved_at end,
      updated_at = now()
  where id = p_post_id;

  return v_new_status;
end;
$$;

revoke all on function public.client_review_post(uuid, text, text) from public, anon;
grant execute on function public.client_review_post(uuid, text, text) to authenticated;

comment on function public.client_review_post(uuid, text, text) is
  'Client-side post approval gateway. Validates caller is a workspace member with role=client, that the post is reviewable, and atomically records the decision in post_approvals and advances posts.status. Replaces a broken two-step client action that silently failed because no RLS policy let clients update posts.';
