---
type: decision
tags: [decision, design]
date: 2026-04-20
status: accepted
---

# Design vibe: premium/editorial + palette preservata

## Contesto
Interfaccia iniziale era asettica. Utente ha skill design installate (`design-taste-frontend`, `emil-design-eng`, `high-end-visual-design`, 25 totali da `pbakaus/impeccable`, `emilkowalski/skill`, `Leonxlnx/taste-skill`).

## Opzioni
- A) Premium/editorial (Vercel/Linear style, bold typography, gradient subtle, micro-motion)
- B) Brutalist/Bold
- C) Glassmorphism warm
- D) Minimalist

## Decisione
**A** come base, con mix elementi di **C** (orbs, blur background, glow cards). **Palette viola/nero PRESERVATA** — utente ha dichiarato di amarla.

## Implementazione
- Font display Space Grotesk (sostituisce Inter per heading)
- 5-layer background stack (mesh + grid + aurora × 3 + grain + vignette)
- `.card-premium` con gradient border 1px
- `.btn-shine` per CTA primari
- Micro-animations cubic-bezier premium
- Vedi [[Features/Design-system]] per dettagli

## Non fatto (lasciato su per follow-up)
- `.card-premium` su TUTTE le pagine (applicato su dashboard + approval, resto mantiene border solido semplice)
- Bottom-bar mobile Android-style
- Skeleton loader generalizzato

## Collegati
- [[Features/Design-system]]
