---
type: decision
tags: [decision, auth]
date: 2026-04-20
status: accepted
---

# Role da raw_user_meta_data

## Problema
Registrazione ora supporta ruoli `freelancer` e `client` con toggle nel form. DB ha trigger `handle_new_user` che auto-crea `public.users`. Come passare il ruolo?

## Opzioni
- **A) Insert manuale client-side dopo signUp** — codice originale
- **B) Role in metadata, trigger legge da metadata** — scelto

## Decisione
**B**. In `signUp({ options: { data: { name, role } } })`. Trigger legge `coalesce(new.raw_user_meta_data->>'role', 'freelancer')`.

## Motivazioni
- Elimina race condition (manual insert poteva collidere con trigger)
- Unico source of truth (il trigger)
- Funziona anche con email confirmation ON (trigger gira comunque)

## Bug risolto
Primi 3 user erano tutti `freelancer` anche quando volevi `client` → il form non passava `role` in metadata, trigger cadeva in fallback.

## Safety-net
RegisterForm fa `update({ role }).eq('id', authData.user.id)` dopo signUp **solo se la sessione è attiva** (email confirmation OFF). Recupera eventuali tentativi precedenti con ruolo sbagliato.

## Collegati
- [[Features/Auth]]
