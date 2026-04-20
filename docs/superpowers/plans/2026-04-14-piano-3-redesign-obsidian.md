# IdeaFlow — Piano 3: Redesign Obsidian Fluid

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sostituire il design system Terra di Siena con Obsidian Fluid — palette nero/viola, Plus Jakarta Sans, animazioni fluid reattive. Restyling puro, nessuna modifica funzionale.

**Architecture:** Tutte le variabili CSS vivono in `globals.css`. I componenti usano `var(--token)` già esistenti — basta aggiornare i valori dei token e le classi Tailwind inline. La Sidebar diventa Client Component per usare `usePathname()`, con la server action di logout estratta in `src/lib/auth/actions.ts`.

**Tech Stack:** Next.js 16 App Router · Tailwind v4 · CSS custom properties · Plus Jakarta Sans (Google Fonts)

---

## Struttura file

```
src/app/globals.css                              ← MODIFICA: variabili Obsidian + keyframes + font
src/app/layout.tsx                              ← MODIFICA: font Plus Jakarta Sans
src/lib/auth/actions.ts                         ← NUOVO: signOut server action (estratta da Sidebar)
src/app/(auth)/layout.tsx                       ← MODIFICA: logo gradiente viola
src/components/auth/LoginForm.tsx               ← MODIFICA: input dark + bottone gradiente
src/components/auth/RegisterForm.tsx            ← MODIFICA: input dark + bottone gradiente
src/components/layout/Sidebar.tsx               ← MODIFICA: 'use client', usePathname, active state
src/components/layout/TopBar.tsx                ← MODIFICA: border viola, bottone gradiente
src/components/layout/WorkspaceSwitcher.tsx     ← MODIFICA: dropdown dark, hover viola
src/components/workspace/WorkspaceForm.tsx      ← MODIFICA: input dark
src/components/posts/PostStatusBadge.tsx        ← MODIFICA: colori su sfondo scuro
src/components/posts/PlatformTabs.tsx           ← MODIFICA: toggle viola con glow
src/components/posts/PostEditor.tsx             ← MODIFICA: input/textarea/select dark
src/components/calendar/CalendarDay.tsx         ← MODIFICA: colori status su sfondo scuro
src/app/(freelancer)/dashboard/page.tsx         ← MODIFICA: animate-mount + stagger stat card
src/app/(freelancer)/calendar/page.tsx          ← MODIFICA: header restyled
src/app/(freelancer)/clients/page.tsx           ← MODIFICA: card dark + animate-mount
src/app/(freelancer)/posts/new/page.tsx         ← MODIFICA: header restyled
```

---

## Task 1: globals.css + root layout (fondamenta)

**File:**
- Modifica: `src/app/globals.css`
- Modifica: `src/app/layout.tsx`

- [ ] **Step 1: Aggiorna globals.css**

```css
/* src/app/globals.css */
@import 'tailwindcss';

@theme {
  --color-background: var(--background);
  --color-surface: var(--surface);
  --color-surface-2: var(--surface-2);
  --color-border: var(--border);
  --color-border-hover: var(--border-hover);
  --color-text-primary: var(--text-primary);
  --color-text-muted: var(--text-muted);
  --color-accent: var(--accent);
  --color-accent-dark: var(--accent-dark);
  --color-accent-glow: var(--accent-glow);
  --color-accent-subtle: var(--accent-subtle);

  --font-family-sans: 'Plus Jakarta Sans', sans-serif;

  --radius-card: 8px;
  --radius-modal: 12px;
  --radius-pill: 9999px;
}

:root {
  --background:    #0F0F14;
  --surface:       #17171F;
  --surface-2:     #1C1C28;
  --border:        rgba(168, 85, 247, 0.12);
  --border-hover:  rgba(168, 85, 247, 0.25);
  --text-primary:  #F0EAF8;
  --text-muted:    #6D6D8A;
  --accent:        #A855F7;
  --accent-dark:   #6D28D9;
  --accent-glow:   rgba(168, 85, 247, 0.25);
  --accent-subtle: rgba(168, 85, 247, 0.08);
}

@keyframes fadeSlideUp {
  from { opacity: 0; transform: translateY(8px); }
  to   { opacity: 1; transform: translateY(0); }
}

* { box-sizing: border-box; }

body {
  background-color: var(--background);
  color: var(--text-primary);
  font-family: 'Plus Jakarta Sans', sans-serif;
}

.animate-mount {
  animation: fadeSlideUp 200ms ease-out forwards;
}

@media (prefers-reduced-motion: reduce) {
  .animate-mount { animation: none; }
}
```

- [ ] **Step 2: Aggiorna layout.tsx**

```tsx
// src/app/layout.tsx
import type { Metadata } from 'next'
import { Plus_Jakarta_Sans } from 'next/font/google'
import './globals.css'

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'IdeaFlow',
  description: 'Archivia e gestisci le tue idee per i social media',
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="it" className={`${plusJakarta.className} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  )
}
```

- [ ] **Step 3: Verifica TypeScript**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit 2>&1; echo "exit: $?"
```

Output atteso: `exit: 0`

- [ ] **Step 4: Avvia dev server e verifica che l'app sia scura**

```bash
cd /Users/trilligianni/ideaflow && npm run dev
```

Apri `http://localhost:3000`. L'app deve apparire con sfondo nero `#0F0F14`. Font deve essere Plus Jakarta Sans (più arrotondato di Inter). Ferma con `Ctrl+C`.

- [ ] **Step 5: Commit**

```bash
git add src/app/globals.css src/app/layout.tsx
git commit -m "feat: replace Terra di Siena with Obsidian Fluid design system"
```

---

## Task 2: Auth layout + forms

**File:**
- Modifica: `src/app/(auth)/layout.tsx`
- Modifica: `src/components/auth/LoginForm.tsx`
- Modifica: `src/components/auth/RegisterForm.tsx`

- [ ] **Step 1: Aggiorna auth layout con logo gradiente**

```tsx
// src/app/(auth)/layout.tsx
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--background)] px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-[10px]"
               style={{ background: 'linear-gradient(135deg, #A855F7, #6D28D9)' }}>
            <span className="text-lg font-bold text-white">I</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">IdeaFlow</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">Social media management</p>
        </div>
        <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-6"
             style={{ boxShadow: '0 8px 32px rgba(0,0,0,0.4)' }}>
          {children}
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Aggiorna LoginForm**

```tsx
// src/components/auth/LoginForm.tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Role } from '@/lib/types'

export default function LoginForm() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    const supabase = createClient()
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password })

    if (authError) {
      setError('Email o password non corretti.')
      setLoading(false)
      return
    }

    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      const { data } = await supabase.from('users').select('role').eq('id', user.id).single()
      const role = data?.role as Role
      router.push(role === 'client' ? '/client/calendar' : '/dashboard')
      router.refresh()
    }
  }

  const inputClass = "rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] transition-colors"

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="email" className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
          Email
        </label>
        <input id="email" type="email" required value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="tu@esempio.com" className={inputClass} />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="password" className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
          Password
        </label>
        <input id="password" type="password" required value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••" className={inputClass} />
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-400">{error}</p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="mt-1 cursor-pointer rounded-[9999px] py-2.5 text-sm font-semibold text-white transition-all disabled:opacity-50"
        style={{
          background: 'linear-gradient(135deg, #A855F7, #6D28D9)',
          boxShadow: loading ? 'none' : '0 0 16px rgba(168,85,247,0.3)',
        }}
      >
        {loading ? 'Accesso...' : 'Accedi'}
      </button>
    </form>
  )
}
```

- [ ] **Step 3: Aggiorna RegisterForm**

```tsx
// src/components/auth/RegisterForm.tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function RegisterForm() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    const supabase = createClient()

    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name } },
    })

    if (authError || !authData.user) {
      setError(authError?.message ?? 'Errore durante la registrazione.')
      setLoading(false)
      return
    }

    const { error: profileError } = await supabase.from('users').insert({
      id: authData.user.id,
      email,
      role: 'freelancer',
    })

    if (profileError) {
      setError('Profilo non creato. Riprova.')
      setLoading(false)
      return
    }

    router.push('/dashboard')
    router.refresh()
  }

  const inputClass = "rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] transition-colors"

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="name" className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
          Nome
        </label>
        <input id="name" type="text" required value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Mario Rossi" className={inputClass} />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="email" className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
          Email
        </label>
        <input id="email" type="email" required value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="tu@esempio.com" className={inputClass} />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="password" className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
          Password
        </label>
        <input id="password" type="password" required minLength={8} value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Minimo 8 caratteri" className={inputClass} />
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-400">{error}</p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="mt-1 cursor-pointer rounded-[9999px] py-2.5 text-sm font-semibold text-white transition-all disabled:opacity-50"
        style={{
          background: 'linear-gradient(135deg, #A855F7, #6D28D9)',
          boxShadow: loading ? 'none' : '0 0 16px rgba(168,85,247,0.3)',
        }}
      >
        {loading ? 'Registrazione...' : 'Crea account'}
      </button>
    </form>
  )
}
```

- [ ] **Step 4: Verifica TypeScript**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit 2>&1; echo "exit: $?"
```

Output atteso: `exit: 0`

- [ ] **Step 5: Commit**

```bash
git add "src/app/(auth)/" src/components/auth/
git commit -m "feat: restyle auth pages with Obsidian Fluid design"
```

---

## Task 3: signOut action + Sidebar con active state

**File:**
- Crea: `src/lib/auth/actions.ts`
- Modifica: `src/components/layout/Sidebar.tsx`

- [ ] **Step 1: Crea src/lib/auth/actions.ts**

```typescript
// src/lib/auth/actions.ts
'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export async function signOut(): Promise<never> {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}
```

- [ ] **Step 2: Aggiorna Sidebar con active state e nuovo stile**

```tsx
// src/components/layout/Sidebar.tsx
'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, Calendar, Users, LogOut } from 'lucide-react'
import { signOut } from '@/lib/auth/actions'

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/calendar', label: 'Calendario', icon: Calendar },
  { href: '/clients', label: 'Clienti', icon: Users },
]

export default function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="flex w-56 flex-col border-r border-[var(--border)] bg-[var(--surface)]">
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5">
        <div
          className="flex h-8 w-8 items-center justify-center rounded-[8px] shrink-0"
          style={{ background: 'linear-gradient(135deg, #A855F7, #6D28D9)' }}
        >
          <span className="text-sm font-bold text-white">I</span>
        </div>
        <span className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
          IdeaFlow
        </span>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 flex flex-col gap-0.5">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const isActive = pathname === href || pathname.startsWith(href + '/')
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 rounded-[8px] px-3 py-2 text-sm transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[var(--accent-subtle)] text-[var(--accent)] border-l-2 border-[var(--accent)]'
                  : 'text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon size={16} />
              {label}
            </Link>
          )
        })}
      </nav>

      {/* Logout */}
      <div className="p-2">
        <form action={signOut}>
          <button
            type="submit"
            className="flex w-full cursor-pointer items-center gap-3 rounded-[8px] px-3 py-2 text-sm text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]"
          >
            <LogOut size={16} />
            Esci
          </button>
        </form>
      </div>
    </aside>
  )
}
```

- [ ] **Step 3: Verifica TypeScript**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit 2>&1; echo "exit: $?"
```

Output atteso: `exit: 0`

- [ ] **Step 4: Commit**

```bash
git add src/lib/auth/actions.ts src/components/layout/Sidebar.tsx
git commit -m "feat: add signOut action and restyle Sidebar with active state"
```

---

## Task 4: TopBar + WorkspaceSwitcher

**File:**
- Modifica: `src/components/layout/TopBar.tsx`
- Modifica: `src/components/layout/WorkspaceSwitcher.tsx`

- [ ] **Step 1: Aggiorna TopBar**

```tsx
// src/components/layout/TopBar.tsx
import Link from 'next/link'
import { Plus } from 'lucide-react'
import WorkspaceSwitcher from './WorkspaceSwitcher'
import { getWorkspaces, getActiveWorkspace } from '@/lib/workspace/queries'

export default async function TopBar() {
  const [workspaces, activeWorkspace] = await Promise.all([
    getWorkspaces(),
    getActiveWorkspace(),
  ])

  return (
    <header className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-6 py-3">
      <WorkspaceSwitcher workspaces={workspaces} activeWorkspace={activeWorkspace} />
      <Link
        href="/posts/new"
        className="flex cursor-pointer items-center gap-2 rounded-[9999px] px-4 py-1.5 text-sm font-semibold text-white transition-all"
        style={{
          background: 'linear-gradient(135deg, #A855F7, #6D28D9)',
          boxShadow: '0 0 16px rgba(168,85,247,0.25)',
        }}
      >
        <Plus size={14} />
        Nuovo post
      </Link>
    </header>
  )
}
```

- [ ] **Step 2: Aggiorna WorkspaceSwitcher**

```tsx
// src/components/layout/WorkspaceSwitcher.tsx
'use client'

import { useState } from 'react'
import { ChevronDown, Plus } from 'lucide-react'
import { switchWorkspace } from '@/lib/workspace/actions'
import type { Workspace } from '@/lib/types'

interface Props {
  workspaces: Workspace[]
  activeWorkspace: Workspace | null
}

export default function WorkspaceSwitcher({ workspaces, activeWorkspace }: Props) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSwitch(id: string) {
    setOpen(false)
    setLoading(true)
    await switchWorkspace(id)
    setLoading(false)
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        disabled={loading}
        className="flex cursor-pointer items-center gap-2 rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 text-sm text-[var(--text-primary)] transition-colors hover:border-[var(--border-hover)] disabled:opacity-50"
      >
        <span className="max-w-[160px] truncate">
          {activeWorkspace?.name ?? 'Nessun workspace'}
        </span>
        <ChevronDown size={14} className="shrink-0 text-[var(--text-muted)]" />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} aria-hidden="true" />
          <div
            className="absolute left-0 top-full z-20 mt-1 w-56 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] py-1"
            style={{ boxShadow: '0 8px 32px rgba(0,0,0,0.5)' }}
          >
            {workspaces.length === 0 && (
              <p className="px-3 py-2 text-xs text-[var(--text-muted)]">
                Nessun workspace. Creane uno.
              </p>
            )}
            {workspaces.map((ws) => (
              <button
                key={ws.id}
                onClick={() => handleSwitch(ws.id)}
                className={`flex w-full cursor-pointer items-center px-3 py-2 text-left text-sm transition-colors hover:bg-[var(--surface-2)] ${
                  ws.id === activeWorkspace?.id
                    ? 'font-medium text-[var(--accent)]'
                    : 'text-[var(--text-primary)]'
                }`}
              >
                {ws.name}
              </button>
            ))}
            <div className="mt-1 border-t border-[var(--border)]">
              <a
                href="/clients"
                onClick={() => setOpen(false)}
                className="flex cursor-pointer items-center gap-2 px-3 py-2 text-sm text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]"
              >
                <Plus size={14} />
                Nuovo workspace
              </a>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
```

- [ ] **Step 3: Verifica TypeScript**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit 2>&1; echo "exit: $?"
```

Output atteso: `exit: 0`

- [ ] **Step 4: Commit**

```bash
git add src/components/layout/TopBar.tsx src/components/layout/WorkspaceSwitcher.tsx
git commit -m "feat: restyle TopBar and WorkspaceSwitcher with Obsidian Fluid"
```

---

## Task 5: Post components + WorkspaceForm

**File:**
- Modifica: `src/components/posts/PostStatusBadge.tsx`
- Modifica: `src/components/posts/PlatformTabs.tsx`
- Modifica: `src/components/posts/PostEditor.tsx`
- Modifica: `src/components/workspace/WorkspaceForm.tsx`

- [ ] **Step 1: Aggiorna PostStatusBadge**

```tsx
// src/components/posts/PostStatusBadge.tsx
import type { PostStatus } from '@/lib/types'

const LABELS: Record<PostStatus, string> = {
  draft: 'Bozza',
  ready: 'Pronto',
  published: 'Pubblicato',
  rejected: 'Rifiutato',
}

const STYLES: Record<PostStatus, string> = {
  draft:     'bg-[var(--surface-2)] text-[var(--text-muted)] border border-[var(--border)]',
  ready:     'bg-[var(--accent-subtle)] text-[var(--accent)]',
  published: 'text-white',
  rejected:  'text-red-400',
}

const INLINE_STYLES: Record<PostStatus, React.CSSProperties> = {
  draft:     {},
  ready:     {},
  published: { background: 'linear-gradient(135deg, #A855F7, #6D28D9)' },
  rejected:  { background: 'rgba(239,68,68,0.1)' },
}

interface Props {
  status: PostStatus
}

export default function PostStatusBadge({ status }: Props) {
  return (
    <span
      className={`inline-flex items-center rounded-[9999px] px-2 py-0.5 text-xs font-medium ${STYLES[status]}`}
      style={INLINE_STYLES[status]}
    >
      {LABELS[status]}
    </span>
  )
}
```

- [ ] **Step 2: Verifica test PostStatusBadge ancora verdi**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/posts/PostStatusBadge.test.tsx 2>&1 | tail -5
```

Output atteso: `4 passed`

- [ ] **Step 3: Aggiorna PlatformTabs**

```tsx
// src/components/posts/PlatformTabs.tsx
'use client'

import type { Platform } from '@/lib/types'

const PLATFORMS: { id: Platform; label: string }[] = [
  { id: 'instagram', label: 'Instagram' },
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'facebook', label: 'Facebook' },
  { id: 'tiktok', label: 'TikTok' },
  { id: 'x', label: 'X' },
]

interface Props {
  selected: Platform[]
  onToggle: (platform: Platform) => void
}

export default function PlatformTabs({ selected, onToggle }: Props) {
  return (
    <div className="flex flex-wrap gap-2">
      {PLATFORMS.map(({ id, label }) => {
        const isSelected = selected.includes(id)
        return (
          <button
            key={id}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onToggle(id)}
            className="cursor-pointer rounded-[9999px] border px-3 py-1 text-sm font-medium transition-all"
            style={isSelected ? {
              background: 'linear-gradient(135deg, #A855F7, #6D28D9)',
              borderColor: 'transparent',
              color: 'white',
              boxShadow: '0 0 12px rgba(168,85,247,0.3)',
            } : {
              background: 'var(--surface-2)',
              borderColor: 'var(--border)',
              color: 'var(--text-muted)',
            }}
          >
            {label}
          </button>
        )
      })}
    </div>
  )
}
```

- [ ] **Step 4: Verifica test PlatformTabs ancora verdi**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/posts/PlatformTabs.test.tsx 2>&1 | tail -5
```

Output atteso: `4 passed`

- [ ] **Step 5: Aggiorna PostEditor**

Sostituisci le classi degli input/textarea/select nel file esistente. Il file è lungo — modifica solo le classi di styling, non la logica.

```tsx
// src/components/posts/PostEditor.tsx
// [sostituisci le classi degli input con queste]

// inputClass riutilizzabile (aggiungilo come costante prima del return):
const inputClass = "rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] transition-colors"

// input titolo: usa inputClass
// select stato: usa inputClass  
// input data: usa inputClass
// textarea caption: usa inputClass + rows={4}
// input hashtag: usa inputClass

// bottone Salva post:
<button
  type="submit"
  disabled={loading}
  className="cursor-pointer rounded-[9999px] px-6 py-2 text-sm font-semibold text-white transition-all disabled:opacity-50"
  style={{
    background: 'linear-gradient(135deg, #A855F7, #6D28D9)',
    boxShadow: loading ? 'none' : '0 0 16px rgba(168,85,247,0.25)',
  }}
>
  {loading ? 'Salvataggio...' : 'Salva post'}
</button>

// bottone tab piattaforma attiva:
className={`rounded-[8px] px-3 py-1 text-sm capitalize transition-colors cursor-pointer ${
  p === activePlatform
    ? 'text-white'
    : 'text-[var(--text-muted)] hover:bg-[var(--surface-2)]'
}`}
style={p === activePlatform ? { background: 'linear-gradient(135deg, #A855F7, #6D28D9)' } : {}}

// link Annulla:
<a
  href="/calendar"
  className="cursor-pointer rounded-[9999px] border border-[var(--border)] px-6 py-2 text-sm font-medium text-[var(--text-muted)] transition-colors hover:border-[var(--border-hover)] hover:text-[var(--text-primary)]"
>
  Annulla
</a>
```

- [ ] **Step 6: Aggiorna WorkspaceForm**

```tsx
// src/components/workspace/WorkspaceForm.tsx
'use client'

import { useState } from 'react'
import { createWorkspace } from '@/lib/workspace/actions'

export default function WorkspaceForm() {
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    setLoading(true)
    setError(null)
    try {
      await createWorkspace(name.trim())
      setName('')
    } catch {
      setError('Errore nella creazione. Riprova.')
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <div className="flex gap-3">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nome cliente (es. Ristorante Bianchi)"
          required
          className="flex-1 rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] transition-colors"
        />
        <button
          type="submit"
          disabled={loading || !name.trim()}
          className="cursor-pointer rounded-[9999px] px-4 py-2 text-sm font-semibold text-white transition-all disabled:opacity-50"
          style={{
            background: 'linear-gradient(135deg, #A855F7, #6D28D9)',
            boxShadow: (loading || !name.trim()) ? 'none' : '0 0 12px rgba(168,85,247,0.25)',
          }}
        >
          {loading ? 'Creazione...' : 'Crea'}
        </button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-400">{error}</p>
      )}
    </form>
  )
}
```

- [ ] **Step 7: Verifica TypeScript + test**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit 2>&1; echo "exit: $?" && npx vitest run src/test/posts/ src/test/workspace/ 2>&1 | tail -6
```

Output atteso: `exit: 0` + `10 passed`

- [ ] **Step 8: Commit**

```bash
git add src/components/posts/ src/components/workspace/
git commit -m "feat: restyle post and workspace components with Obsidian Fluid"
```

---

## Task 6: CalendarDay

**File:**
- Modifica: `src/components/calendar/CalendarDay.tsx`

- [ ] **Step 1: Aggiorna colori status nel calendario**

```tsx
// src/components/calendar/CalendarDay.tsx
import Link from 'next/link'
import type { PostWithVersions } from '@/lib/types'

const STATUS_BG: Record<string, string> = {
  draft:     'rgba(168,85,247,0.08)',
  ready:     'rgba(168,85,247,0.18)',
  published: 'linear-gradient(135deg, #A855F7, #6D28D9)',
  rejected:  'rgba(239,68,68,0.15)',
}

const STATUS_COLOR: Record<string, string> = {
  draft:     '#6D6D8A',
  ready:     '#A855F7',
  published: '#ffffff',
  rejected:  '#F87171',
}

interface Props {
  day: number | null
  isToday: boolean
  posts: PostWithVersions[]
}

export default function CalendarDay({ day, isToday, posts }: Props) {
  if (day === null) {
    return <div className="min-h-[90px] bg-[var(--background)]" />
  }

  return (
    <div className="min-h-[90px] bg-[var(--background)] p-1">
      <span
        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium`}
        style={isToday ? {
          background: 'linear-gradient(135deg, #A855F7, #6D28D9)',
          color: 'white',
        } : {
          color: 'var(--text-muted)',
        }}
      >
        {day}
      </span>
      <div className="mt-0.5 flex flex-col gap-0.5">
        {posts.slice(0, 3).map((post) => (
          <Link
            key={post.id}
            href={`/posts/${post.id}/edit`}
            className="truncate rounded px-1 py-0.5 text-xs leading-tight cursor-pointer"
            style={{
              background: STATUS_BG[post.status] ?? STATUS_BG.draft,
              color: STATUS_COLOR[post.status] ?? STATUS_COLOR.draft,
            }}
          >
            {post.title}
          </Link>
        ))}
        {posts.length > 3 && (
          <span className="text-xs text-[var(--text-muted)]">+{posts.length - 3}</span>
        )}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Verifica test CalendarView ancora verdi**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/calendar/ 2>&1 | tail -5
```

Output atteso: `4 passed`

- [ ] **Step 3: Commit**

```bash
git add src/components/calendar/CalendarDay.tsx
git commit -m "feat: restyle CalendarDay with Obsidian Fluid colors"
```

---

## Task 7: Pagine — animate-mount + stagger

**File:**
- Modifica: `src/app/(freelancer)/dashboard/page.tsx`
- Modifica: `src/app/(freelancer)/calendar/page.tsx`
- Modifica: `src/app/(freelancer)/clients/page.tsx`
- Modifica: `src/app/(freelancer)/posts/new/page.tsx`

- [ ] **Step 1: Aggiorna dashboard con animate-mount e stagger**

```tsx
// src/app/(freelancer)/dashboard/page.tsx
import Link from 'next/link'
import { Plus, Clock, CheckCircle, AlertCircle } from 'lucide-react'
import { getActiveWorkspace } from '@/lib/workspace/queries'
import { getPosts } from '@/lib/posts/queries'
import PostStatusBadge from '@/components/posts/PostStatusBadge'

export default async function DashboardPage() {
  const workspace = await getActiveWorkspace()

  if (!workspace) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center animate-mount">
        <p className="mb-4 text-[var(--text-muted)]">Nessun workspace. Inizia creandone uno.</p>
        <Link
          href="/clients"
          className="cursor-pointer rounded-[9999px] px-4 py-2 text-sm font-semibold text-white transition-all"
          style={{ background: 'linear-gradient(135deg, #A855F7, #6D28D9)', boxShadow: '0 0 16px rgba(168,85,247,0.25)' }}
        >
          Crea workspace
        </Link>
      </div>
    )
  }

  const posts = await getPosts(workspace.id)
  const now = new Date()
  const in7Days = new Date(now)
  in7Days.setDate(in7Days.getDate() + 7)

  const upcoming = posts.filter(
    (p) => p.scheduled_at && new Date(p.scheduled_at) >= now && new Date(p.scheduled_at) <= in7Days && p.status !== 'published'
  )
  const pendingApproval = posts.filter(
    (p) => p.status === 'ready' && p.post_approvals.some((a) => a.status === 'pending')
  )
  const drafts = posts.filter((p) => p.status === 'draft')

  const statCards = [
    { label: 'In scadenza (7gg)', value: upcoming.length, icon: Clock, delay: 0 },
    { label: 'In attesa approvazione', value: pendingApproval.length, icon: AlertCircle, delay: 40 },
    { label: 'Bozze', value: drafts.length, icon: CheckCircle, delay: 80 },
  ]

  return (
    <div>
      <div className="mb-8 flex items-center justify-between animate-mount">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">Dashboard</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">{workspace.name}</p>
        </div>
        <Link
          href="/posts/new"
          className="flex cursor-pointer items-center gap-2 rounded-[9999px] px-4 py-1.5 text-sm font-semibold text-white transition-all"
          style={{ background: 'linear-gradient(135deg, #A855F7, #6D28D9)', boxShadow: '0 0 16px rgba(168,85,247,0.25)' }}
        >
          <Plus size={14} />
          Nuovo post
        </Link>
      </div>

      {/* Stat cards con stagger */}
      <div className="mb-8 grid grid-cols-3 gap-4">
        {statCards.map(({ label, value, icon: Icon, delay }) => (
          <div
            key={label}
            className="animate-mount rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5 transition-all hover:border-[var(--border-hover)] cursor-default"
            style={{ animationDelay: `${delay}ms`, boxShadow: '0 2px 12px rgba(0,0,0,0.3)' }}
          >
            <div className="flex items-center gap-2 text-[var(--text-muted)]">
              <Icon size={15} />
              <span className="text-xs font-medium uppercase tracking-wide">{label}</span>
            </div>
            <p className="mt-3 text-3xl font-bold tracking-tight"
               style={{ background: 'linear-gradient(135deg, #A855F7, #6D28D9)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              {value}
            </p>
          </div>
        ))}
      </div>

      {/* Post in scadenza */}
      {upcoming.length > 0 && (
        <section>
          <h2 className="mb-4 text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
            Post in scadenza questa settimana
          </h2>
          <ul className="flex flex-col gap-2">
            {upcoming.map((post, i) => (
              <li
                key={post.id}
                className="animate-mount flex items-center justify-between rounded-[8px] border border-[var(--border)] bg-[var(--surface)] p-3 transition-all hover:border-[var(--border-hover)]"
                style={{ animationDelay: `${120 + i * 40}ms` }}
              >
                <div>
                  <p className="text-sm font-medium text-[var(--text-primary)]">{post.title}</p>
                  {post.scheduled_at && (
                    <p className="text-xs text-[var(--text-muted)]">
                      {new Date(post.scheduled_at).toLocaleDateString('it-IT', {
                        weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
                      })}
                    </p>
                  )}
                </div>
                <PostStatusBadge status={post.status} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {posts.length === 0 && (
        <div className="animate-mount rounded-[12px] border border-dashed border-[var(--border)] p-8 text-center"
             style={{ animationDelay: '120ms' }}>
          <p className="mb-4 text-sm text-[var(--text-muted)]">Nessun post ancora. Crea il primo.</p>
          <Link
            href="/posts/new"
            className="cursor-pointer rounded-[9999px] px-4 py-2 text-sm font-semibold text-white transition-all"
            style={{ background: 'linear-gradient(135deg, #A855F7, #6D28D9)' }}
          >
            Crea post
          </Link>
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Aggiorna calendar page**

```tsx
// src/app/(freelancer)/calendar/page.tsx
import Link from 'next/link'
import { Plus } from 'lucide-react'
import { getActiveWorkspace } from '@/lib/workspace/queries'
import { getPosts } from '@/lib/posts/queries'
import CalendarView from '@/components/calendar/CalendarView'

export default async function CalendarPage() {
  const workspace = await getActiveWorkspace()

  if (!workspace) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center animate-mount">
        <p className="mb-4 text-[var(--text-muted)]">Nessun workspace selezionato.</p>
        <Link href="/clients"
          className="cursor-pointer rounded-[9999px] px-4 py-2 text-sm font-semibold text-white transition-all"
          style={{ background: 'linear-gradient(135deg, #A855F7, #6D28D9)' }}>
          Crea il tuo primo workspace
        </Link>
      </div>
    )
  }

  const posts = await getPosts(workspace.id)

  return (
    <div>
      <div className="mb-6 flex items-center justify-between animate-mount">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">Calendario</h1>
        <Link href="/posts/new"
          className="flex cursor-pointer items-center gap-2 rounded-[9999px] px-4 py-1.5 text-sm font-semibold text-white transition-all"
          style={{ background: 'linear-gradient(135deg, #A855F7, #6D28D9)', boxShadow: '0 0 16px rgba(168,85,247,0.25)' }}>
          <Plus size={14} />
          Nuovo post
        </Link>
      </div>
      <div className="animate-mount" style={{ animationDelay: '60ms' }}>
        <CalendarView posts={posts} />
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Aggiorna clients page**

```tsx
// src/app/(freelancer)/clients/page.tsx
import { Users } from 'lucide-react'
import { getWorkspaces, getActiveWorkspace } from '@/lib/workspace/queries'
import { switchWorkspace } from '@/lib/workspace/actions'
import WorkspaceForm from '@/components/workspace/WorkspaceForm'

export default async function ClientsPage() {
  const [workspaces, activeWorkspace] = await Promise.all([
    getWorkspaces(),
    getActiveWorkspace(),
  ])

  return (
    <div className="max-w-2xl">
      <h1 className="mb-8 text-2xl font-semibold tracking-tight text-[var(--text-primary)] animate-mount">
        Clienti
      </h1>

      <section className="mb-8">
        <h2 className="mb-4 text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
          Workspace ({workspaces.length})
        </h2>

        {workspaces.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">Nessun workspace. Creane uno qui sotto.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {workspaces.map((ws, i) => (
              <li
                key={ws.id}
                className="animate-mount flex items-center justify-between rounded-[12px] border p-4 transition-all"
                style={{
                  animationDelay: `${i * 40}ms`,
                  borderColor: ws.id === activeWorkspace?.id ? '#A855F7' : 'var(--border)',
                  background: ws.id === activeWorkspace?.id ? 'var(--accent-subtle)' : 'var(--surface)',
                  boxShadow: ws.id === activeWorkspace?.id ? '0 0 0 1px rgba(168,85,247,0.2)' : 'none',
                }}
              >
                <div className="flex items-center gap-3">
                  <Users size={16} className="text-[var(--text-muted)]" />
                  <span className="text-sm font-medium text-[var(--text-primary)]">{ws.name}</span>
                </div>
                {ws.id === activeWorkspace?.id ? (
                  <span className="text-xs font-semibold text-[var(--accent)]">Attivo</span>
                ) : (
                  <form action={switchWorkspace.bind(null, ws.id)}>
                    <button type="submit"
                      className="cursor-pointer text-xs text-[var(--text-muted)] transition-colors hover:text-[var(--accent)]">
                      Attiva
                    </button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section
        className="animate-mount rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-6"
        style={{ animationDelay: `${Math.min(workspaces.length, 8) * 40 + 40}ms`, boxShadow: '0 2px 12px rgba(0,0,0,0.3)' }}
      >
        <h2 className="mb-4 text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
          Nuovo workspace
        </h2>
        <WorkspaceForm />
      </section>
    </div>
  )
}
```

- [ ] **Step 4: Aggiorna posts/new page**

```tsx
// src/app/(freelancer)/posts/new/page.tsx
import { redirect } from 'next/navigation'
import { getActiveWorkspace } from '@/lib/workspace/queries'
import PostEditor from '@/components/posts/PostEditor'

export default async function NewPostPage() {
  const workspace = await getActiveWorkspace()
  if (!workspace) redirect('/clients')

  return (
    <div>
      <div className="mb-8 animate-mount">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">Nuovo post</h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">Workspace: {workspace.name}</p>
      </div>
      <div className="animate-mount" style={{ animationDelay: '60ms' }}>
        <PostEditor workspaceId={workspace.id} />
      </div>
    </div>
  )
}
```

- [ ] **Step 5: Verifica TypeScript + tutti i test**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit 2>&1; echo "exit: $?" && npx vitest run 2>&1 | tail -6
```

Output atteso: `exit: 0` + `30 passed`

- [ ] **Step 6: Test visivo end-to-end**

```bash
cd /Users/trilligianni/ideaflow && npm run dev
```

Verifica:
1. `/login` — sfondo nero, card viola, font Plus Jakarta Sans
2. `/dashboard` — stat card con numero viola gradiente, animazione mount
3. `/clients` — lista workspace con bordo viola sull'attivo
4. `/calendar` — griglia scura, post colorati
5. Sidebar — link attivo evidenziato viola con bordo sinistro
6. TopBar — bottone "Nuovo post" con glow viola

Ferma con `Ctrl+C`.

- [ ] **Step 7: Commit finale**

```bash
git add "src/app/(freelancer)/"
git commit -m "feat: restyle all pages with animate-mount and Obsidian Fluid"
```

---

## Riepilogo Piano 3

Al termine di questo piano l'app ha:
- Palette Obsidian completa (nero `#0F0F14` + viola sfumato `#A855F7 → #6D28D9`)
- Font Plus Jakarta Sans su tutta l'app
- Sidebar con active state viola + logo gradiente
- Tutti i bottoni CTA con gradiente + glow
- Animazione mount su card e pagine (fadeSlideUp 200ms)
- Stagger sulle liste (40ms per item)
- Input/textarea dark con focus ring viola
- `prefers-reduced-motion` rispettato
- 30 test invariati e verdi
