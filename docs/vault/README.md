# IdeaFlow Vault

Knowledge base del progetto in formato Obsidian-friendly.

## Come aprire con Obsidian

1. Scarica Obsidian: https://obsidian.md
2. Apri Obsidian → **Open folder as vault** → seleziona questa cartella (`docs/vault/`)
3. Accetta la creazione di `.obsidian/` (config locale, ignorata da git)
4. Abilita i plugin core consigliati:
   - **Graph view** — visualizza le relazioni tra note
   - **Backlinks** — vedi quali note linkano alla corrente
   - **Outgoing links** — link uscenti
   - **Tag pane** — filtra per tag
5. (Opzionale) Plugin community utili:
   - **Dataview** — query live sui frontmatter
   - **Excalidraw** — diagrammi
   - **Templater** — template personalizzati

## Entry point

→ [[_Home]] — dashboard con navigazione completa.

## Struttura

- `_Home.md` — indice
- `Architecture/` — stack, data model, RLS, workflow
- `Features/` — documentazione per feature
- `Migrations/` — log cronologico migrations + `_Index.md`
- `Decisions/` — ADR (architectural decision records) con context/option/choice
- `Operations/` — setup dev, test, troubleshooting, deploy

## Convenzioni

- **Wikilinks**: `[[Nome nota]]` per link interno (Obsidian navigable)
- **Frontmatter**: ogni file inizia con `--- tags/aliases/date ---`
- **Tag**: `#architecture`, `#feature`, `#decision`, `#migration`, etc.
- Ogni modifica maggiore al codice → aggiornare nota corrispondente (live doc)

## Editing senza Obsidian

Puoi editare tutto con VS Code / qualsiasi editor markdown. I wikilink `[[...]]` rimangono leggibili in Git/GitHub anche se non risolvibili.

## Git

Il vault è commitato col repo. Solo `.obsidian/` (config locale) è in `.gitignore`.
