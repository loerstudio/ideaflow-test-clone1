---
type: index
tags: [resume, restart, briefing]
aliases: [Resume, Restart, Briefing]
---

# 🚀 Resume — restart guide

Apri questa nota per prima a inizio sessione Claude.

## Prompt per ripartire

**Con handoff preparato (caso standard dal 2026-04-21)**:

```
Riprendiamo IdeaFlow. Leggi PRIMA:
- docs/vault/_NextSession.md (handoff con protocollo di ripartenza)

Poi segui il protocollo di quella nota.
```

**Restart generico (senza handoff)**:

```
Riprendiamo IdeaFlow. Leggi:
- docs/vault/_Home.md
- docs/vault/_Resume.md
- docs/vault/Roadmap.md
- ultima sessione in docs/vault/Sessions/

Poi dimmi cosa hai capito e quale item della roadmap affrontiamo.
```

## Cosa leggere dove

| Informazione | Dove |
|---|---|
| **Handoff sessione attuale** (stato + priority + diagnostica aperta) | [[_NextSession]] |
| **Strategia produzione** (macro-roadmap A-H) | [[Macro-roadmap]] |
| **TODO tattici** (priorità alta/media/bassa live) | [[Roadmap]] / [[Roadmap.base]] |
| **Ultima sessione** (log dettagliato) | [[Sessions.base]] (più recente in cima) |
| **Feature attive** | [[Features.base]] |
| **Decisioni architetturali** | [[Decisions.base]] |
| **Stack & data model** visuali | [[Architecture/Stack.canvas]] · [[Architecture/Data-model.canvas]] |
| **Limiti pratici media + free tier** | [[Decisions/2026-04-20-free-tier-storage-strategy]] |
| **Setup ambiente** | [[Operations/Development]] |

## Convenzioni vault per nuove modifiche

| Cosa creo | Dove |
|---|---|
| Nuova migration | `Migrations/NNN-name.md` + aggiorna [[Migrations/_Index]] |
| Decisione tecnica | `Decisions/YYYY-MM-DD-titolo.md` + aggiorna [[Decisions/_Index]] |
| Nuova feature | `Features/<Nome>.md` |
| Bug fix non banale | sezione in [[Operations/Troubleshooting]] |
| Fine sessione | `Sessions/YYYY-MM-DD-titolo.md` con riepilogo + TODO |
| Nuovo roadmap item | `Roadmap/NN-slug.md` con frontmatter standard |

**Frontmatter standard**:

```yaml
---
type: feature | decision | migration | session | roadmap | operation | architecture | snapshot | index
status: ...        # vocab per type (vedi esempi esistenti)
tags: [...]
date: YYYY-MM-DD   # per note datate
created: YYYY-MM-DD  # per note ongoing (feature, roadmap)
---
```

## Collegati
- [[_Home]]
- [[_NextSession]]
- [[Macro-roadmap]]
- [[Roadmap]]
