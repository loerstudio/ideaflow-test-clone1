# IdeaFlow — Redesign Obsidian Fluid

## Goal

Sostituire il design system "Terra di Siena" con il nuovo sistema "Obsidian Fluid": palette nero + viola, tipografia Plus Jakarta Sans, animazioni fluid reattive. Nessuna modifica funzionale — restyling puro.

## Palette — Obsidian

```css
--background:     #0F0F14;   /* Sfondo principale */
--surface:        #17171F;   /* Card, sidebar, pannelli */
--surface-2:      #1C1C28;   /* Input, dropdown, elementi nidificati */
--border:         rgba(168, 85, 247, 0.12);   /* Separatori default */
--border-hover:   rgba(168, 85, 247, 0.25);   /* Separatori hover */
--text-primary:   #F0EAF8;   /* Testo principale */
--text-muted:     #6D6D8A;   /* Testo secondario, label, placeholder */
--accent:         #A855F7;   /* Viola primario */
--accent-dark:    #6D28D9;   /* Viola scuro (gradient end) */
--accent-glow:    rgba(168, 85, 247, 0.25);   /* Glow box-shadow */
--accent-subtle:  rgba(168, 85, 247, 0.08);   /* Sfondo nav attivo, badge subtle */
```

Gradiente standard: `linear-gradient(135deg, #A855F7, #6D28D9)`

## Tipografia

- **Font**: Plus Jakarta Sans (Google Fonts)
- Import: `https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap`
- Applicato su `<body>` nel root layout
- Headings: weight 600, `letter-spacing: -0.02em`
- Body: weight 400, `line-height: 1.6`
- Label/muted: weight 500, `color: var(--text-muted)`, `font-size: 12px`, `text-transform: uppercase`, `letter-spacing: 0.06em`

## Animazioni Fluid

Tutte le animazioni rispettano `prefers-reduced-motion: reduce` (disabilitate se impostato).

### Mount (card, pagine, liste)
```css
@keyframes fadeSlideUp {
  from { opacity: 0; transform: translateY(8px); }
  to   { opacity: 1; transform: translateY(0); }
}
.animate-mount { animation: fadeSlideUp 200ms ease-out forwards; }
```

### Stagger liste
Ogni item di una lista riceve `animation-delay` crescente: item N → `N * 40ms` (max 8 items: 320ms totale).

```tsx
// Esempio
items.map((item, i) => (
  <div key={item.id} className="animate-mount" style={{ animationDelay: `${i * 40}ms` }}>
```

### Hover card
```css
.card-hover {
  transition: transform 150ms ease-out, border-color 150ms ease-out, box-shadow 150ms ease-out;
}
.card-hover:hover {
  transform: scale(1.01);
  border-color: var(--border-hover);
  box-shadow: 0 4px 24px rgba(168, 85, 247, 0.08);
}
```

### Bottoni CTA (gradiente viola)
```css
.btn-primary {
  background: linear-gradient(135deg, #A855F7, #6D28D9);
  transition: box-shadow 150ms ease-out, opacity 150ms ease-out;
}
.btn-primary:hover {
  box-shadow: 0 0 20px var(--accent-glow);
  opacity: 0.92;
}
```

### Sidebar nav attivo
```css
.nav-active {
  background: var(--accent-subtle);
  border-left: 2px solid var(--accent);
  color: var(--accent);
}
```

## Struttura file modificati

```
src/app/globals.css                         ← MODIFICA: nuove CSS variables + font import + keyframes
src/app/layout.tsx                          ← MODIFICA: applica font Plus Jakarta Sans su body
src/components/layout/Sidebar.tsx           ← MODIFICA: logo gradiente, nav active state viola
src/components/layout/TopBar.tsx            ← MODIFICA: border viola sottile, sfondo surface
src/components/layout/WorkspaceSwitcher.tsx ← MODIFICA: dropdown dark, hover viola
src/components/workspace/WorkspaceForm.tsx  ← MODIFICA: input dark styling
src/components/posts/PostStatusBadge.tsx    ← MODIFICA: colori status su palette scura
src/components/posts/PlatformTabs.tsx       ← MODIFICA: toggle viola con glow
src/components/posts/PostEditor.tsx         ← MODIFICA: input/textarea dark
src/components/calendar/CalendarDay.tsx     ← MODIFICA: celle dark, colori status aggiornati
src/app/(freelancer)/dashboard/page.tsx     ← MODIFICA: stat card animate-mount + stagger
src/app/(freelancer)/calendar/page.tsx      ← MODIFICA: header restyled
src/app/(freelancer)/clients/page.tsx       ← MODIFICA: lista workspace card dark
src/app/(freelancer)/posts/new/page.tsx     ← MODIFICA: header restyled
src/app/(auth)/login/page.tsx               ← MODIFICA: layout dark centrato
src/app/(auth)/register/page.tsx            ← MODIFICA: layout dark centrato
src/components/auth/LoginForm.tsx           ← MODIFICA: input dark styling
src/components/auth/RegisterForm.tsx        ← MODIFICA: input dark styling
```

## Componente per componente

### globals.css
- Rimuove tutto il blocco `:root` Terra di Siena
- Inserisce le nuove variabili Obsidian (light mode = dark by default, nessun toggle)
- Aggiunge `@import` Google Fonts Plus Jakarta Sans
- Aggiunge keyframe `fadeSlideUp` e classe `.animate-mount`
- Aggiunge classe `.card-hover` e `.btn-primary` per animazioni riutilizzabili
- `body`: `font-family: 'Plus Jakarta Sans', sans-serif`

### layout.tsx (root)
- Rimuove import del font Inter/Geist precedente
- Applica `font-family` Plus Jakarta Sans via className su `<body>`

### Sidebar.tsx
- Logo: `<span>` con testo "IdeaFlow" sostituito da box con gradiente viola
- Link attivo: rilevato via `usePathname()` (client component) → classe `.nav-active`
- Hover sui link inattivi: `text-muted → text-primary` con transizione 150ms
- Bottone Esci: stesso stile hover, icona `LogOut` color `--text-muted`

### TopBar.tsx
- `bg-[var(--surface)]` + `border-b border-[var(--border)]`
- Bottone "Nuovo post": `.btn-primary` con glow all'hover

### WorkspaceSwitcher.tsx
- Dropdown: `bg-[var(--surface)]`, border `var(--border)`
- Item hover: `bg-[var(--surface-2)]`
- Item attivo: `text-[var(--accent)]` + font-medium

### PostStatusBadge.tsx
Nuovi stili su sfondo scuro:
```
draft:     bg surface-2, text muted, border default
ready:     bg accent-subtle, text accent
published: gradient viola, text white
rejected:  bg rgba(239,68,68,0.1), text #F87171
```

### PlatformTabs.tsx
- Selected: gradiente viola + glow sottile
- Unselected: `bg-surface-2`, border default, hover → border accent

### Dashboard page
- Stat card: `.card-hover` + `.animate-mount` con stagger (0ms, 40ms, 80ms)
- Numero stat: gradient text viola
- Lista upcoming: animate-mount con stagger

### Auth pages (login/register)
- Layout: `bg-[var(--background)]` full screen centrato
- Card form: `bg-[var(--surface)]`, border `var(--border)`, border-radius 16px
- Logo in cima con gradiente viola

## Non incluso in questo redesign
- Modifiche funzionali o nuove feature
- Dark/light mode toggle (app è dark-only con Obsidian)
- Animazioni page transition (fuori scope)
- Responsive mobile (fuori scope)
