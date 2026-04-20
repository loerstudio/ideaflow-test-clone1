---
tags: [resume, restart, briefing]
aliases: [Resume, Restart, Briefing]
---

# 🚀 Resume — restart guide

**Apri questa nota per primo all'inizio di ogni nuova sessione Claude.**

---

## Cosa dire a Claude per ripartire

Copia-incolla nel nuovo prompt:

```
Riprendiamo IdeaFlow. Leggi:
- docs/vault/_Home.md
- docs/vault/_Resume.md
- docs/vault/Sessions/2026-04-20-sprint.md (ultima sessione)
- docs/vault/Roadmap.md (TODO prioritizzati)

Poi dimmi cosa hai capito e quale item della roadmap affrontiamo.
```

Claude legge ~6k token totali invece di rileggere tutta la conversazione passata.

---

## Setup ambiente (verifica prima di lavorare)

### CLI tools
```bash
which ffmpeg && ffmpeg -version | head -1     # ffmpeg 8.1
which exiftool && exiftool -ver               # 13.55
which supabase && supabase --version          # 2.90
node --version                                # v20+
```

Se mancano:
```bash
brew install ffmpeg exiftool supabase/tap/supabase
```

### Dev server
```bash
cd /Users/trilligianni/ideaflow
npm install   # se serve
npm run dev   # http://localhost:3000
```

### MCP Supabase (per Claude)
File `.mcp.json` già presente in repo root. Se Claude dice "MCP non disponibile":
1. In Claude Code: `/mcp`
2. Selezione `supabase` → `Authenticate`
3. OAuth browser → conferma
4. `claude mcp list` deve mostrare `✓ Connected`

Se manca completamente: vedi [[Operations/Development]] sezione MCP.

### Variabili .env.local
```
NEXT_PUBLIC_SUPABASE_URL=https://omopmpyqgnfhjrggxsgg.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<tua-anon-key>
```

---

## Stato snapshot (aggiornato 2026-04-20 fine sessione)

### Codice
- Branch: `feat/foundation-auth`
- 75/75 vitest passing
- 0 errori TypeScript app code
- Ultimo commit: bug fix media pipeline (proxy + temp path + compress threshold)

### Database (10 migrations applicate)
| Tabella | Righe |
|---|---|
| auth.users / public.users | 3 |
| workspaces | 2 |
| posts | 1 |
| media_assets | 0 |
| notifications | 0 |

### Account test
- `trilligianni1234@gmail.com` (freelancer, principale)
- 2 altri user di test recenti

### Feature attive
- ✅ Auth completo (login/register con role toggle, logout)
- ✅ 3 ruoli area (admin, client, auth-pages)
- ✅ Workspace management con click-to-add cliente
- ✅ Post CRUD + workflow 8 stati
- ✅ Media upload pipeline (ffmpeg + exiftool)
- ✅ Approval flow cliente con feedback
- ✅ Notifiche realtime con bell
- ✅ Toast system globale
- ✅ Dashboard con charts (bar/donut/bars)
- ✅ Idee con delete (entrambi i ruoli)
- ✅ Chat realtime
- ✅ Appointments

### Manca ancora (vedi [[Roadmap]])
- ⏸ Pubblicazione automatica social (Ayrshare)
- ⏸ Bottom-bar mobile
- ⏸ Card-premium su tutte le pagine
- ⏸ Skeleton loaders
- ⏸ Refactor signed upload URL per production

---

## Azione TUA pendente

✅ Nessuna. Free tier confermato (no upgrade 25€/mese), pipeline ricomprime SEMPRE i video con strategia adattiva (1080p→720p→480p) garantendo output < 45 MB sotto cap Supabase 50 MB.

Vedi [[Decisions/2026-04-20-free-tier-storage-strategy]] per dettagli.

Limiti pratici da tenere a mente:
- Immagini ≤ 30 MB
- Video ≤ 200 MB pre-compress
- Output finale ≤ 45 MB garantito (errore chiaro se non possibile)

---

## Verifica prima del lavoro

Quando Claude parte, dovrebbe lui (o tu) eseguire:

```bash
cd /Users/trilligianni/ideaflow
git status        # aspettato: "nothing to commit, working tree clean"
git log --oneline -5
npx tsc --noEmit 2>&1 | grep -v "test/" | grep -v "Cannot find name" | head -5
npx vitest run | tail -3
```

Se test rotti / typecheck rosso → fix PRIMA di ogni nuovo lavoro.

---

## Convenzioni vault per nuove modifiche

Quando Claude implementa qualcosa di nuovo, deve:

1. **Migration nuova** → crea `Migrations/NNN-name.md` + aggiorna `Migrations/_Index.md`
2. **Decisione tecnica** → ADR in `Decisions/YYYY-MM-DD-titolo.md` + aggiorna `Decisions/_Index.md`
3. **Feature nuova** → crea/aggiorna `Features/<Nome>.md`
4. **Bug fix non banale** → aggiungi sezione in `Operations/Troubleshooting.md`
5. **Fine sessione** → crea `Sessions/YYYY-MM-DD-titolo.md` con riepilogo + TODO

## Collegati
- [[_Home]]
- [[Roadmap]]
- [[Sessions/2026-04-20-sprint]]
- [[Operations/Development]]
- [[Operations/Troubleshooting]]
