---
tags: [index, home]
aliases: [Home, Index, Dashboard]
---

# 🏠 IdeaFlow — Vault

Knowledge base del progetto. Apri questa cartella (`docs/vault/`) come **vault Obsidian** per navigare con grafo + backlinks + search.

> Primo setup Obsidian:
> 1. Apri Obsidian → **Open folder as vault** → scegli `docs/vault/`
> 2. Abilita plugin core: `Graph view`, `Backlinks`, `Outgoing links`, `Tag pane`, `Daily notes`
> 3. (opz) installa community plugin **Dataview** per query live sui tag

---

## 🚀 Per riprendere

→ **[[_Resume]]** — apri SEMPRE per primo: briefing rapido + copy-paste prompt per Claude
→ **[[Roadmap]]** — TODO prioritizzati con tempi
→ **[[Snapshots/2026-04-20-db-state]]** — stato DB ultimo snapshot

---

## 🧭 Navigazione rapida

### Architettura
- [[Architecture/Stack]] — tech stack e principi
- [[Architecture/Data-model]] — tabelle DB + relazioni
- [[Architecture/RLS-policies]] — row-level security + RPC
- [[Architecture/Workflow-states]] — stati post e transizioni
- [[Architecture/Folder-structure]] — mappa del codice

### Feature
- [[Features/Auth]] — login, registrazione, ruoli
- [[Features/Media-pipeline]] — upload foto/video, ffmpeg, exif strip
- [[Features/Post-approval]] — workflow SMM ↔ cliente
- [[Features/Notifications]] — bell, realtime, triggers
- [[Features/Ideas-chat-appointments]] — collaborazione
- [[Features/Design-system]] — palette, font, pattern

### Migrazioni database
- [[Migrations/_Index]] — elenco cronologico

### Decisioni architetturali (ADR)
- [[Decisions/_Index]]

### Operatività
- [[Operations/Development]] — come lavorare in locale
- [[Operations/Testing]] — vitest, migrations test
- [[Operations/Deploy]] — checklist deploy Vercel
- [[Operations/Troubleshooting]] — problemi comuni

### Sessioni di lavoro (log cronologico)
- [[Sessions/2026-04-20-sprint]] — sprint mega: media pipeline, approval, notifiche, design refresh, vault setup

### Piani & spec storici
- `../superpowers/plans/` — piani implementativi (auth, freelancer core, redesign, collab)
- `../superpowers/specs/` — spec design originali

---

## 📊 Stato progetto (snapshot)

| Area | Stato |
|---|---|
| Schema DB | 10 migrations applicate ✅ |
| Auth (Supabase) | ✅ login/register/role toggle |
| Media pipeline | ✅ ffmpeg + exiftool |
| Post approval | ✅ 8 stati + feedback loop |
| Notifiche realtime | ✅ bell + triggers DB |
| Design refresh | ✅ Space Grotesk + aurora + card-premium |
| Test | 75/75 vitest passing |
| TypeScript | 0 errori app code |

---

## 🏷️ Tag cloud principali

`#architecture` `#migration` `#feature` `#decision` `#rls` `#security` `#ui` `#supabase` `#nextjs`
