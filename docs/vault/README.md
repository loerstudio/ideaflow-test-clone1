# IdeaFlow Vault

Knowledge base del progetto in formato Obsidian.

## Aprire con Obsidian

1. Scarica Obsidian: https://obsidian.md
2. **Open folder as vault** → seleziona `docs/vault/`
3. Plugin community consigliati (Settings → Community plugins → Browse):
   - **Dataview** — query live su tag/frontmatter (sblocca [[Roadmap]] e [[_Home]] dinamici)
   - **Templater** — template avanzati
   - **Linter** — normalizza frontmatter on save
   - **Tag Wrangler** — gestione tag

Plugin core già attivi: Graph view, Backlinks, Outgoing links, Tag pane, Templates, Properties, Daily notes, Canvas.

## Entry point

→ [[_Home]] — dashboard con navigazione completa.
→ [[_Resume]] — briefing rapido per ripartire dopo una pausa.
→ [[Roadmap]] — TODO prioritizzati con Dataview.

## Struttura

- `_Home.md`, `_Resume.md`, `Roadmap.md` — entry point
- `Architecture/` — stack, data model, RLS, workflow
- `Features/` — documentazione per feature
- `Migrations/` — log cronologico + `_Index.md`
- `Decisions/` — ADR con context/options/choice
- `Operations/` — setup dev, test, troubleshooting, deploy
- `Roadmap/` — una nota atomica per item TODO
- `Sessions/` — log cronologico sessioni di lavoro
- `Snapshots/` — snapshot DB / stato
- `Templates/` — scaffold per nuove note (nascosto)
- `_Archive/` — note storiche non operative (nascosto)

## Convenzioni

- **Wikilinks**: `[[Nome nota]]` per link interno
- **Frontmatter standard**:
  ```yaml
  ---
  type: feature | decision | migration | session | roadmap | operation
  status: draft | active | done | deprecated
  tags: [...]
  created: YYYY-MM-DD
  ---
  ```
- **Tag**: `#architecture`, `#feature`, `#decision`, `#migration`, ecc.

## Editing senza Obsidian

Tutto è markdown standard. VS Code / qualsiasi editor funziona. I wikilink restano leggibili su GitHub anche se non navigabili.

## Git

`.obsidian/` condiviso in parte: `app.json`, `core-plugins.json`, `community-plugins.json`, `templates.json`, `graph.json` commitati. `workspace.json` e `plugins/*/data.json` ignorati (user-local).
