-- supabase/migrations/006_find_user_rpc.sql
--
-- RPC sicura per lookup user tramite email. Serve al freelancer per associare
-- un cliente esistente a un workspace via `/clients`.
--
-- Senza questa, RLS users_own (auth.uid() = id) blocca la lettura di righe
-- diverse dalla propria → /clients mostra sempre "Nessun utente trovato".

create or replace function public.find_user_by_email(p_email text)
returns table (id uuid, role text)
language sql
security definer
stable
set search_path = ''
as $$
  select u.id, u.role::text
  from public.users u
  where lower(trim(u.email)) = lower(trim(p_email))
  limit 1;
$$;

-- Solo utenti autenticati possono chiamare.
revoke all on function public.find_user_by_email(text) from public, anon;
grant execute on function public.find_user_by_email(text) to authenticated;

comment on function public.find_user_by_email(text) is
  'Lookup user via email (security definer, bypassa RLS users_own). Ritorna solo id+role, no PII.';
