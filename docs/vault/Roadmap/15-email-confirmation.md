---
type: roadmap
priority: bassa
effort: "15min"
status: code-done-pending-dashboard
tags: [roadmap, auth]
created: 2026-04-20
completed: 2026-04-21
---

# Email confirmation Supabase

Dashboard Supabase → Auth → Email → enable "Confirm email". Aggiornare RegisterForm con messaggio "Controlla email per confermare".

## Stato 2026-04-21

- ✅ **Codice applicativo completo** (commit `7b67afc`). RegisterForm ora gestisce il caso `data.user && !data.session` mostrando un success panel con focus-move su h2 "Controlla la tua email", echo dell'email, link "Torna al login". State machine unica. 6 test coprono il flusso.
- ⚠️ **Toggle dashboard ANCORA da attivare**: utente deve abilitare Auth → Email → "Confirm email" sul progetto Supabase `omopmpyqgnfhjrggxsgg`. Finché resta OFF, `data.session` arriva già popolata e il redirect standard a /dashboard o /client/calendar continua a funzionare — nessuna regressione.
- Una volta fatto il toggle, considerare anche: personalizzazione template email di conferma (oggetto + body in italiano) e scadenza link (default 24h va bene).

## Collegati
- [[Roadmap]]
- [[Features/Auth]]
- Commit: `7b67afc` feat(auth): email confirmation flow in RegisterForm
