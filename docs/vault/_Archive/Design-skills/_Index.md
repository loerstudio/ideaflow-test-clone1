---
tags: [design-skill, index]
aliases: [Design skills, Skills design]
---

# 🎨 Design Skills — Index

26 skill design importate da repository GitHub. Queste sono **reference / linee guida** per il design (NON skill invocabili dal tool Skill di Claude Code, vivono come note Obsidian).

Origine: copiate da `.agents/skills/` (gitignored locale) → ora versionate nel vault.

---

## Per fonte

### `pbakaus/impeccable` (17 skills)
Filosofia: design "impeccable", ogni dettaglio curato.

- [[adapt/SKILL]] — adattamento contesto
- [[animate/SKILL]] — animazioni e motion
- [[audit/SKILL]] — review/audit design
- [[bolder/SKILL]] — più visivo, più bold
- [[clarify/SKILL]] — pulizia/chiarezza
- [[colorize/SKILL]] — palette colori
- [[critique/SKILL]] — critica strutturata + riferimenti `cognitive-load`, `heuristics-scoring`, `personas`
- [[delight/SKILL]] — micro-interazioni che sorprendono
- [[distill/SKILL]] — sintesi
- [[impeccable/SKILL]] — meta-skill principale + 9 reference sub-files (color, craft, extract, interaction, motion, responsive, spatial, typography, ux-writing)
- [[layout/SKILL]] — composizione spaziale
- [[optimize/SKILL]] — performance + minimalismo
- [[overdrive/SKILL]] — spinta espressiva massima
- [[polish/SKILL]] — finitura dettagli
- [[quieter/SKILL]] — toni più bassi, riduzione rumore
- [[shape/SKILL]] — forme e geometria
- [[typeset/SKILL]] — tipografia avanzata

### `Leonxlnx/taste-skill` (8 skills)
Anti-slop frontend engineering, design taste calibrato.

- [[design-taste-frontend/SKILL]] — ⭐ skill principale (DESIGN_VARIANCE 8, MOTION 6, DENSITY 4)
- [[full-output-enforcement/SKILL]] — output generation rules
- [[gpt-taste/SKILL]] — taste cross-LLM
- [[high-end-visual-design/SKILL]] — wow factor / luxury feel
- [[industrial-brutalist-ui/SKILL]] — brutalist style
- [[minimalist-ui/SKILL]] — minimalismo
- [[redesign-existing-projects/SKILL]] — refactor design progetti esistenti
- [[stitch-design-taste/SKILL]] — generator DESIGN.md per Google Stitch

### `emilkowalski/skill` (1 skill)
- [[emil-design-eng/SKILL]] — design engineering style firma Emil Kowalski (Vercel)

---

## Per uso pratico

### Quando scegliere quale skill

| Obiettivo | Skill da consultare |
|---|---|
| Set palette colori | [[colorize/SKILL]], [[impeccable/reference/color-and-contrast]] |
| Tipografia | [[typeset/SKILL]], [[impeccable/reference/typography]] |
| Layout/grid | [[layout/SKILL]], [[impeccable/reference/spatial-design]] |
| Animazioni | [[animate/SKILL]], [[impeccable/reference/motion-design]] |
| Micro-interazioni | [[delight/SKILL]], [[impeccable/reference/interaction-design]] |
| Review/critica | [[critique/SKILL]], [[audit/SKILL]] |
| Refresh radicale | [[redesign-existing-projects/SKILL]], [[bolder/SKILL]] |
| Calmare design troppo carico | [[quieter/SKILL]], [[minimalist-ui/SKILL]] |
| Componenti React/Tailwind | [[design-taste-frontend/SKILL]] |
| Design language premium | [[high-end-visual-design/SKILL]], [[emil-design-eng/SKILL]] |
| UX writing | [[impeccable/reference/ux-writing]] |
| Responsive | [[impeccable/reference/responsive-design]] |
| Accessibility/cognitive load | [[critique/reference/cognitive-load]] |

### Già applicate al progetto IdeaFlow

Vedi [[Decisions/2026-04-20-design-vibe-premium]] e [[Features/Design-system]]:
- [[design-taste-frontend/SKILL]] — typography rules, anti-slop, Grid over flex math
- [[emil-design-eng/SKILL]] — design engineering pattern
- [[polish/SKILL]] — finiture micro
- [[colorize/SKILL]] (parziale) — palette viola/nero curata

---

## Come consultare durante una sessione

1. Apri questa nota in Obsidian
2. Identifica obiettivo dalla tabella sopra
3. Apri la skill via wikilink
4. Leggi le direttive (sono linee-guida prescrittive con esempi)
5. Applica al codice + documenta scelta in `Decisions/`

Ogni skill ha frontmatter `name:` + `description:` originale → utili per Obsidian search e Dataview.

## Aggiornamenti

Se nuove skill vengono installate in `.agents/skills/`, ricopiare nel vault:
```bash
rm -rf docs/vault/Design-skills && cp -r .agents/skills docs/vault/Design-skills
# poi rigenerare _Index.md
```

## Collegati
- [[Features/Design-system]]
- [[Decisions/2026-04-20-design-vibe-premium]]
- [[_Home]]
