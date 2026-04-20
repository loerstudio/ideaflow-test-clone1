---
type: feature
status: active
tags: [feature, auth, supabase]
created: 2026-04-20
---

# Auth

Stack: **Supabase Auth** (email/password) + Next.js proxy (ex middleware).

## Flusso registrazione

1. User apre `/register` o `/register?role=client&email=xyz`
2. Compila form, toggle Social media manager / Cliente
3. `supabase.auth.signUp({ email, password, options: { data: { name, role } } })`
4. Trigger DB `handle_new_user` crea riga `public.users` con `role` letto da `raw_user_meta_data->>'role'` (fallback `freelancer`)
5. Redirect a `/dashboard` (freelancer) o `/client/calendar` (client)

## Flusso login

`supabase.auth.signInWithPassword` → proxy Next 16 (`src/proxy.ts`) controlla ruolo e reindirizza:
- Freelancer → `/dashboard`
- Client → `/client/calendar`
- Unauth su route protetta → `/login`

## Flusso logout

Server action `signOut` (`src/lib/auth/actions.ts`): `supabase.auth.signOut()` + `redirect('/login')`.

**Note**: proxy skippa le Server Action POST (header `next-action`) per evitare conflitto redirect che generava "An unexpected response from the server".

## Registrazione cliente via URL

Link copiabile dal freelancer:
```
/register?role=client&email=cliente@example.com&lock=1
```

- `role=client` → pre-seleziona toggle
- `email=` → prefill campo (converte `+` interpretato come spazio → `+`)
- `lock=1` → nasconde toggle ruolo

## RLS e trigger

Vedi [[Architecture/RLS-policies]] + trigger `on_auth_user_created` in [[Architecture/Data-model]].

## File
- `src/components/auth/LoginForm.tsx`
- `src/components/auth/RegisterForm.tsx`
- `src/lib/auth/actions.ts`
- `src/lib/auth/redirect.ts` (logica pure, testata)
- `src/app/(auth)/layout.tsx` (hero split-screen)
- `src/proxy.ts` (guard)

## Collegati
- [[Migrations/001-schema]]
- [[Migrations/002-rls]]
- [[Decisions/2026-04-20-role-from-metadata]]
