---
tags: [resume, restart, briefing]
aliases: [Resume, Restart, Briefing]
---

# 🚀 Resume — restart guide

Apri questa nota per prima a inizio sessione Claude.

## Prompt per ripartire

```
Riprendiamo IdeaFlow. Leggi:
- docs/vault/_Home.md
- docs/vault/_Resume.md
- docs/vault/Roadmap.md
- ultima sessione in docs/vault/Sessions/

Poi dimmi cosa hai capito e quale item della roadmap affrontiamo.
```

## Stato corrente

- **Branch**: `feat/foundation-auth` (default su GitHub `Trilligianni/ideaflow`)
- **Test**: 75/75 vitest passing · 0 errori TS app code
- **DB**: 10 migrations applicate su Supabase `omopmpyqgnfhjrggxsgg`
- **Ultimo sprint**: [[Sessions/2026-04-20-sprint]]

### Feature attive

Auth, workspace management, post CRUD + workflow 8 stati, media pipeline (ffmpeg+exiftool), approval flow con feedback, notifiche realtime + bell, toast, dashboard charts, idee, chat realtime, appointments.

### Pending utente

Nessuna. Free tier confermato (no upgrade). Pipeline ricomprime sempre i video con strategia adattiva 1080p→720p→480p, output <45MB sotto cap Supabase 50MB.

Limiti pratici:
- Immagini ≤ 30 MB
- Video ≤ 200 MB pre-compress
- Output finale ≤ 45 MB (errore chiaro se non possibile)

Dettagli: [[Decisions/2026-04-20-free-tier-storage-strategy]].

## TODO

Vedi [[Roadmap]] — tabella live Dataview. Prioritari 🔴: 3 item (verify media, toast actions, fix post_version_media).

## Setup ambiente

Procedure complete in [[Operations/Development]] (CLI tools, dev server, health check, MCP Supabase, workflow migration).

## Convenzioni vault per nuove modifiche

| Cosa creo | Dove |
|---|---|
| Nuova migration | `Migrations/NNN-name.md` + aggiorna `Migrations/_Index.md` |
| Decisione tecnica | `Decisions/YYYY-MM-DD-titolo.md` + aggiorna `Decisions/_Index.md` |
| Nuova feature | `Features/<Nome>.md` |
| Bug fix non banale | sezione in `Operations/Troubleshooting.md` |
| Fine sessione | `Sessions/YYYY-MM-DD-titolo.md` con riepilogo + TODO |
| Nuovo roadmap item | `Roadmap/NN-slug.md` con frontmatter standard |

**Frontmatter standard** per note operative:
```yaml
---
type: feature | decision | migration | session | roadmap | operation
status: draft | active | done | deprecated
tags: [...]
created: YYYY-MM-DD
---
```

## Collegati
- [[_Home]]
- [[Roadmap]]
- [[Operations/Development]]
- [[Operations/Troubleshooting]]
