---
type: decision
status: accepted
tags: [decision, design, palette]
date: 2026-04-21
---

# Palette canonica: viola/nero (non Terra di Siena)

## Contesto

`CLAUDE.md` globale documenta palette "Terra di Siena" (`--accent: #C2703A`). Il codice di `globals.css` + componenti auth implementa invece palette **viola/nero** (`--accent: #A855F7`, `--background: #08070E`, gradient `#A855F7 → #6D28D9` hardcoded nei form).

L'audit WCAG di accessibility-lead ha rilevato il mismatch e identificato che il gradient bottoni submit viola ha contrasto **3.20:1** (FAIL AA per testo normale, serve 4.5:1).

## Opzioni valutate

### A. Allineare codice a CLAUDE.md → Terra di Siena

- Pro: coerenza con constitutional memory
- Contro: rework visuale pesante, l'utente ha scelto viola/nero per questo progetto

### B. Mantenere viola/nero e aggiornare CLAUDE.md + vault

- Pro: rispetta scelta utente, minimo refactor visivo
- Contro: richiede scurire gradient submit per conformità AA

## Decisione

**Opzione B.** Palette canonica di IdeaFlow è **viola/nero** su dark background. Terra di Siena accantonata.

## Motivazione

Scelta utente esplicita del 2026-04-21. Il design system è già implementato con palette viola in `globals.css`. Il mismatch con CLAUDE.md globale è dichiarato obsoleto per questo progetto.

## Conseguenze

### Codice
- Nessun cambio a `globals.css --accent` e derivati.
- Gradient submit scurito al start: `#A855F7 → #6D28D9` diventa `#8B47D6 → #6D28D9` per conformità contrast AA 4.5:1 (testo bianco font-semibold ~14px).
- Testo error `text-red-400` → `text-red-300` per alzare contrasto su dark.

### Documentazione
- [[Features/Design-system]] aggiornato con palette effettiva.
- `CLAUDE.md` globale `/Users/trilligianni/CLAUDE.md` resta autoritativo a livello **generale** ma la sua sezione palette è **superseded** per IdeaFlow da questo ADR.

### Design tokens (futuro)
- Migrare i gradient hardcoded nei componenti a CSS variables dedicate (`--accent-gradient-start`, `--accent-gradient-end`) per permettere audit contrast centralizzato.

## Collegati
- [[Features/Design-system]]
- [[Decisions/_Index]]
- [[Decisions/2026-04-20-design-vibe-premium]]
