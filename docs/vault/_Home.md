---
type: index
tags: [index, home]
aliases: [Home, Index, Dashboard]
---

# 🏠 IdeaFlow — Vault

Knowledge base del progetto. Apri `docs/vault/` come **vault Obsidian**.

> Primo setup:
> 1. **Open folder as vault** → `docs/vault/`
> 2. Plugin community consigliati: **Dataview** · **Templater** · **Linter** · **Tag Wrangler**
> 3. Template folder: `Templates/` (configurato in `.obsidian/templates.json`)

---

## 🚀 Per riprendere

→ **[[_NextSession]]** — se stai ripartendo dopo `/clear`, leggi qui
→ [[_Resume]] — briefing rapido + prompt Claude
→ [[Roadmap]] — TODO live (via Base)

## 🧭 Navigazione

### Architettura
- Canvas: [[Architecture/Stack.canvas|Stack visual]] · [[Architecture/Data-model.canvas|Data model visual]]
- Note: [[Architecture/Stack]] · [[Architecture/Data-model]] · [[Architecture/RLS-policies]] · [[Architecture/Workflow-states]] · [[Architecture/Folder-structure]]

### Feature attive

![[Features.base]]

### Decisioni (ADR)
- Indice live: [[Decisions.base]] — oppure [[Decisions/_Index]]

### Migrazioni
- Indice live: [[Migrations.base]] — oppure [[Migrations/_Index]]

### Operatività
- [[Operations/Development]] · [[Operations/Testing]] · [[Operations/Deploy]] · [[Operations/Troubleshooting]]

### Sessioni

![[Sessions.base]]

### Snapshots
- [[Snapshots/2026-04-20-db-state]]

### Piani & spec attivi (fuori vault)

- `docs/superpowers/specs/` — spec design
- `docs/superpowers/plans/` — plan implementativi

---

## 📊 Stato progetto

| Area | Stato |
|---|---|
| Schema DB | 13 migrations ✅ (ultima: `013_client_review_post`) |
| Auth Supabase | ✅ + email confirmation + invitation token |
| Media pipeline | ✅ ffmpeg + exiftool |
| Post approval | ✅ 8 stati + feedback |
| Notifiche realtime | ✅ bell + trigger |
| Design refresh | ✅ |
| Test | 134/134 passing · 0 errori TS app code |
| Pilastri fatti | 3 (invitations), 5 (email) |
| Pilastri aperti | 4 (bottom-bar mobile), 2 (Ayrshare) |
| Bug aperto | 🔴 dropdown positioning (vedi [[_NextSession]]) |

---

## 🏷️ Tag principali

`#architecture` `#feature` `#decision` `#migration` `#rls` `#security` `#ui` `#supabase`

## 🗂️ Cartelle nascoste

- `_Archive/` — note storiche non operative. Escluso da search via `userIgnoreFilters`.
- `Templates/` — scaffold per nuove note.
