---
tags: [index, home]
aliases: [Home, Index, Dashboard]
---

# 🏠 IdeaFlow — Vault

Knowledge base del progetto. Apri `docs/vault/` come **vault Obsidian**.

> Primo setup:
> 1. **Open folder as vault** → `docs/vault/`
> 2. Plugin community consigliati: **Dataview** · **Templater** · **Linter** · **Tag Wrangler**
> 3. Template folder: `Templates/` (già configurato in `.obsidian/templates.json`)

---

## 🚀 Per riprendere

→ **[[_NextSession]]** — se stai ripartendo dopo `/clear`, LEGGI QUESTA PER PRIMA
→ [[_Resume]] — briefing rapido + prompt Claude
→ [[Roadmap]] — TODO con Dataview live
→ [[Sessions/2026-04-21-a11y-calendar-planning]] — ultima sessione

---

## 🧭 Navigazione

### Architettura
- [[Architecture/Stack]] · [[Architecture/Data-model]] · [[Architecture/RLS-policies]] · [[Architecture/Workflow-states]] · [[Architecture/Folder-structure]]

### Feature attive

```dataview
list
from "Features"
where type = "feature" and status = "active"
sort file.name asc
```

### Decisioni (ADR)
- [[Decisions/_Index]]

### Migrazioni
- [[Migrations/_Index]]

### Operatività
- [[Operations/Development]] · [[Operations/Testing]] · [[Operations/Deploy]] · [[Operations/Troubleshooting]]

### Sessioni

```dataview
table without id file.link as Sessione, date as Data
from "Sessions"
sort date desc
limit 5
```

### Snapshots
- [[Snapshots/2026-04-20-db-state]]

### Piani & spec attivi

- **Spec calendar Sprint 1**: `../superpowers/specs/2026-04-21-calendar-sprint-1-design.md` (month view split layout + filter + entità)
- **Plan calendar Sprint 1**: `../superpowers/plans/2026-04-21-calendar-sprint-1-implementation.md` (20 task, Task 1-4 done)
- `../superpowers/plans/` — altri piani implementativi
- `../superpowers/specs/` — spec design originali

---

## 📊 Stato progetto

| Area | Stato |
|---|---|
| Schema DB | 11 migrations ✅ (ultima: `011_ideas_deadline`) |
| Auth Supabase | ✅ |
| Media pipeline | ✅ ffmpeg + exiftool |
| Post approval | ✅ 8 stati + feedback |
| Notifiche realtime | ✅ bell + trigger |
| Design refresh | ✅ |
| Test | 81/81 passing |
| Calendar Sprint 1 | 🔄 in corso (Task 4/20) |
| Auth WCAG 2.2 AA | ✅ GO (5 blocker + 7 quick wins risolti) |
| TypeScript | 0 errori app code |

---

## 🏷️ Tag principali

`#architecture` `#feature` `#decision` `#migration` `#rls` `#security` `#ui` `#supabase`

## 🗂️ Cartelle nascoste

- `_Archive/` — note storiche non operative (es. Design-skills, 40 note). Escluso da search/graph via `userIgnoreFilters`.
- `Templates/` — scaffold per nuove note. Escluso da search.
