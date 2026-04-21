---
type: feature
status: active
tags: [feature, design, ui, css]
aliases: [Design system, Palette]
created: 2026-04-20
---

# Design system

Vibe: **premium/editorial** con palette viola/nero (ADR: [[Decisions/2026-04-21-palette-viola-nero-canonica]]). Riferimento skill applicate: `design-taste-frontend`, `emil-design-eng`.

**CLAUDE.md globale supersession**: il `CLAUDE.md` a `/Users/trilligianni/CLAUDE.md` menziona palette "Terra di Siena" come default generale. Per IdeaFlow questa sezione è **obsoleta**: vale la palette viola/nero documentata qui.

## Palette

| Token | Value | Uso |
|---|---|---|
| `--background` | `#08070E` | sfondo app |
| `--surface` | `#14141C` | card/sidebar |
| `--surface-2` | `#1C1C28` | card annidata/input |
| `--border` | `rgba(168,85,247,0.14)` | bordo default |
| `--border-hover` | `rgba(168,85,247,0.35)` | hover |
| `--text-primary` | `#F0EAF8` | testo principale |
| `--text-muted` | `#7A7895` | testo secondario |
| `--accent` | `#A855F7` | viola brand |
| `--accent-dark` | `#6D28D9` | gradient end |
| `--accent-light` | `#C084FC` | highlight |
| `--accent-glow` | `rgba(168,85,247,0.30)` | shadow |
| `--accent-subtle` | `rgba(168,85,247,0.10)` | backdrop tinted |

Gradient: `--gradient-accent` (135deg accent → accent-dark) usato su bottoni primari e logo.

**Nota WCAG contrast**: il gradient submit usa start scurito `#8B47D6` (non `#A855F7`) per garantire contrasto ≥ 4.5:1 con testo bianco font-semibold ~14px. Vedi [[Decisions/2026-04-21-palette-viola-nero-canonica]].

## Font

- **Display**: Space Grotesk (500, 600, 700) — headings con `font-display text-3xl font-bold tracking-tighter`
- **Body**: Plus Jakarta Sans (400-700)
- **Mono**: Geist Mono — per ID, path, codici

Variables CSS: `--font-sans`, `--font-display`, `--font-geist-mono`.

## Background stack (globali via `BackgroundDecor`)

5 layer sovrapposti, tutti `pointer-events: none`:

1. **Mesh** — 4 radial gradient viola sfumati angolari (base colore)
2. **Grid dots** — pallini 28px viola 12% alpha + maschera radiale
3. **Aurora × 3** — blob 420-680px blurrati, animazioni 28/36/44s sfalsate
4. **Grain noise** — SVG fractalNoise con `mix-blend-mode: overlay`
5. **Vignette** — ellisse scura ai bordi

## Card premium `.card-premium`

- Solid border + gradient overlay via `::before` (opacity 0.85 → 1 on hover)
- Top highlight line 1px viola sfumato
- Shadow soft → shadow glow viola on hover
- Hover lift transform

## Pattern utility

- `.pattern-dots` — pallini 20px
- `.pattern-grid-lines` — griglia 32px
- `.pattern-diagonal` — righe 45° 18px spacing
- `.pattern-fade` — maschera fade verticale (combinabile)

## Button effects

- `.btn-shine` — riflesso diagonal bianco across su hover
- Bottoni primari: `var(--gradient-accent) + boxShadow: var(--shadow-glow)`

## Animations

- `animate-mount` — fade + slide-up 240ms cubic-bezier(0.22, 1, 0.36, 1)
- `animate-glow` — box-shadow pulse 3s
- `animate-float` — translateY 4s (per orb)
- `shimmer` — usata in `.skeleton`
- `hover-lift` — utility transform on hover
- `prefers-reduced-motion` disabilita tutto

## Altri dettagli

- Scrollbar viola custom (webkit + firefox)
- `::selection` viola 35%
- `:focus-visible` outline viola offset 2px
- Toast system: `components/ui/Toast.tsx` — provider + `useToast()` hook

## Skill applicate (dal repo `.agents/skills/`)

- `design-taste-frontend` (Leonxlnx) — tipografia anti-slop, Grid over flex math, icons, dark mode
- `emil-design-eng` — design engineering
- `polish` (pbakaus) — finitura dettagli

## Collegati
- [[Architecture/Stack]]
