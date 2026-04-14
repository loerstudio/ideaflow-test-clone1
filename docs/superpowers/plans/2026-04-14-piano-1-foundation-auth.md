# IdeaFlow — Piano 1: Foundation & Auth

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Costruire le fondamenta di IdeaFlow — schema DB, RLS, tipi TypeScript, client Supabase, middleware di protezione route, pagine di login/registrazione, e layout protetti per freelancer e cliente.

**Architecture:** Next.js 16 App Router con route groups `(auth)` e `(freelancer)` e cartella `client/`. Supabase gestisce auth e DB con RLS per isolamento dati. Il middleware intercetta ogni richiesta, verifica sessione e ruolo, e reindirizza di conseguenza.

**Tech Stack:** Next.js 16.2 · Supabase (@supabase/ssr 0.10, @supabase/supabase-js 2.103) · Tailwind CSS v4 · TypeScript · Vitest + React Testing Library

---

## Piani correlati

- **Piano 2:** Freelancer core — workspace switcher, calendario, editor post
- **Piano 3:** Client portal — inviti email, approvazione post

---

## Struttura file

```
supabase/migrations/
  001_schema.sql          ← schema completo (new)
  002_rls.sql             ← RLS policies (new)

src/
  lib/
    types.ts              ← tipi dominio condivisi (new)
    auth/
      redirect.ts         ← logica redirect pura, testabile (new)
    supabase/
      client.ts           ← browser client (new)
      server.ts           ← server client (new)
  middleware.ts           ← protezione route + refresh sessione (new)
  components/
    auth/
      LoginForm.tsx        ← form login con Supabase auth (new)
      RegisterForm.tsx     ← form registrazione freelancer (new)
  app/
    (auth)/
      layout.tsx           ← layout centrato per auth pages (new)
      login/page.tsx       ← pagina login (new)
      register/page.tsx    ← pagina registrazione (new)
    (freelancer)/
      layout.tsx           ← verifica ruolo=freelancer lato server (new)
      dashboard/page.tsx   ← placeholder dashboard (new)
    client/
      layout.tsx           ← verifica ruolo=client lato server (new)
      calendar/page.tsx    ← placeholder calendario cliente (new)
    page.tsx               ← redirect basato su auth+ruolo (modify)
    layout.tsx             ← invariato
    globals.css            ← invariato (design system già configurato)

src/test/
  auth/
    redirect.test.ts       ← unit test logica redirect (new)
    LoginForm.test.tsx     ← test componente login (new)
```

---

## Task 1: Schema database

**File:**
- Crea: `supabase/migrations/001_schema.sql`

- [ ] **Step 1: Scrivi la migration SQL**

```sql
-- supabase/migrations/001_schema.sql

-- Extensions
create extension if not exists "uuid-ossp";

-- Users (specchio di auth.users con ruolo)
create table public.users (
  id         uuid references auth.users(id) on delete cascade primary key,
  email      text not null,
  role       text not null check (role in ('freelancer', 'client')),
  created_at timestamptz not null default now()
);

-- Workspace (appartiene a un freelancer)
create table public.workspaces (
  id             uuid primary key default uuid_generate_v4(),
  name           text not null,
  freelancer_id  uuid not null references public.users(id) on delete cascade,
  created_at     timestamptz not null default now()
);

-- Membri workspace (cliente ↔ workspace)
create table public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  client_id    uuid not null references public.users(id) on delete cascade,
  primary key (workspace_id, client_id)
);

-- Post
create table public.posts (
  id           uuid primary key default uuid_generate_v4(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  title        text not null,
  status       text not null default 'draft'
               check (status in ('draft', 'ready', 'published', 'rejected')),
  scheduled_at timestamptz,
  created_at   timestamptz not null default now()
);

-- Versioni post (una per piattaforma per post)
create table public.post_versions (
  id         uuid primary key default uuid_generate_v4(),
  post_id    uuid not null references public.posts(id) on delete cascade,
  platform   text not null check (platform in ('instagram', 'linkedin', 'facebook', 'tiktok', 'x')),
  caption    text not null default '',
  media_urls text[] not null default '{}',
  hashtags   text[] not null default '{}',
  unique (post_id, platform)
);

-- Approvazioni post
create table public.post_approvals (
  id         uuid primary key default uuid_generate_v4(),
  post_id    uuid not null references public.posts(id) on delete cascade,
  client_id  uuid not null references public.users(id) on delete cascade,
  status     text not null default 'pending'
             check (status in ('pending', 'approved', 'rejected')),
  comment    text,
  created_at timestamptz not null default now(),
  unique (post_id, client_id)
);
```

- [ ] **Step 2: Esegui nel Supabase Dashboard**

Vai su `https://supabase.com/dashboard/project/rkkspcimucmaluuuqbcb/sql/new`, incolla il contenuto di `001_schema.sql` e clicca **Run**.

Verifica che tutte e 6 le tabelle appaiano in **Table Editor**.

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/001_schema.sql
git commit -m "feat: add database schema migration"
```

---

## Task 2: RLS policies

**File:**
- Crea: `supabase/migrations/002_rls.sql`

- [ ] **Step 1: Scrivi le RLS policies**

```sql
-- supabase/migrations/002_rls.sql

-- Abilita RLS su tutte le tabelle
alter table public.users enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.posts enable row level security;
alter table public.post_versions enable row level security;
alter table public.post_approvals enable row level security;

-- users: ogni utente vede solo sé stesso
create policy "users_own" on public.users
  for all using (auth.uid() = id);

-- workspaces: freelancer gestisce i propri; cliente legge il suo
create policy "workspaces_freelancer_all" on public.workspaces
  for all using (freelancer_id = auth.uid());

create policy "workspaces_client_select" on public.workspaces
  for select using (
    exists (
      select 1 from public.workspace_members
      where workspace_id = workspaces.id
        and client_id = auth.uid()
    )
  );

-- workspace_members: freelancer gestisce; cliente legge i propri
create policy "workspace_members_freelancer_all" on public.workspace_members
  for all using (
    exists (
      select 1 from public.workspaces
      where id = workspace_id
        and freelancer_id = auth.uid()
    )
  );

create policy "workspace_members_client_select" on public.workspace_members
  for select using (client_id = auth.uid());

-- posts: freelancer gestisce i propri workspace; cliente legge dal suo workspace
create policy "posts_freelancer_all" on public.posts
  for all using (
    exists (
      select 1 from public.workspaces
      where id = posts.workspace_id
        and freelancer_id = auth.uid()
    )
  );

create policy "posts_client_select" on public.posts
  for select using (
    exists (
      select 1 from public.workspace_members
      where workspace_id = posts.workspace_id
        and client_id = auth.uid()
    )
  );

-- post_versions: stesso accesso dei post
create policy "post_versions_freelancer_all" on public.post_versions
  for all using (
    exists (
      select 1 from public.posts p
      join public.workspaces w on w.id = p.workspace_id
      where p.id = post_versions.post_id
        and w.freelancer_id = auth.uid()
    )
  );

create policy "post_versions_client_select" on public.post_versions
  for select using (
    exists (
      select 1 from public.posts p
      join public.workspace_members wm on wm.workspace_id = p.workspace_id
      where p.id = post_versions.post_id
        and wm.client_id = auth.uid()
    )
  );

-- post_approvals: freelancer legge; cliente gestisce le proprie
create policy "post_approvals_freelancer_select" on public.post_approvals
  for select using (
    exists (
      select 1 from public.posts p
      join public.workspaces w on w.id = p.workspace_id
      where p.id = post_approvals.post_id
        and w.freelancer_id = auth.uid()
    )
  );

create policy "post_approvals_client_all" on public.post_approvals
  for all using (client_id = auth.uid());
```

- [ ] **Step 2: Esegui nel Supabase Dashboard**

Vai su `https://supabase.com/dashboard/project/rkkspcimucmaluuuqbcb/sql/new`, incolla `002_rls.sql` e clicca **Run**.

Verifica in **Authentication → Policies** che ogni tabella abbia le policy attive.

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/002_rls.sql
git commit -m "feat: add RLS policies for role-based data isolation"
```

---

## Task 3: Tipi TypeScript

**File:**
- Crea: `src/lib/types.ts`

- [ ] **Step 1: Crea il file dei tipi**

```typescript
// src/lib/types.ts

export type Role = 'freelancer' | 'client'
export type PostStatus = 'draft' | 'ready' | 'published' | 'rejected'
export type Platform = 'instagram' | 'linkedin' | 'facebook' | 'tiktok' | 'x'
export type ApprovalStatus = 'pending' | 'approved' | 'rejected'

export interface AppUser {
  id: string
  email: string
  role: Role
  created_at: string
}

export interface Workspace {
  id: string
  name: string
  freelancer_id: string
  created_at: string
}

export interface Post {
  id: string
  workspace_id: string
  title: string
  status: PostStatus
  scheduled_at: string | null
  created_at: string
}

export interface PostVersion {
  id: string
  post_id: string
  platform: Platform
  caption: string
  media_urls: string[]
  hashtags: string[]
}

export interface PostApproval {
  id: string
  post_id: string
  client_id: string
  status: ApprovalStatus
  comment: string | null
  created_at: string
}

export interface PostWithVersions extends Post {
  post_versions: PostVersion[]
  post_approvals: PostApproval[]
}
```

- [ ] **Step 2: Verifica che TypeScript non dia errori**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit
```

Output atteso: nessun errore.

- [ ] **Step 3: Commit**

```bash
git add src/lib/types.ts
git commit -m "feat: add domain types"
```

---

## Task 4: Client Supabase (browser + server)

**File:**
- Crea: `src/lib/supabase/client.ts`
- Crea: `src/lib/supabase/server.ts`

- [ ] **Step 1: Crea il browser client**

```typescript
// src/lib/supabase/client.ts
import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
```

- [ ] **Step 2: Crea il server client**

```typescript
// src/lib/supabase/server.ts
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // Server Component — il middleware si occupa dei cookie
          }
        },
      },
    }
  )
}
```

- [ ] **Step 3: Verifica TypeScript**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit
```

Output atteso: nessun errore.

- [ ] **Step 4: Commit**

```bash
git add src/lib/supabase/client.ts src/lib/supabase/server.ts
git commit -m "feat: add Supabase browser and server clients"
```

---

## Task 5: Logica redirect + test unitari

**File:**
- Crea: `src/lib/auth/redirect.ts`
- Crea: `src/test/auth/redirect.test.ts`

- [ ] **Step 1: Scrivi il test (TDD — deve fallire)**

```typescript
// src/test/auth/redirect.test.ts
import { describe, it, expect } from 'vitest'
import { getRedirectPath } from '@/lib/auth/redirect'

describe('getRedirectPath', () => {
  it('reindirizza utente non autenticato a /login', () => {
    expect(getRedirectPath(false, null, '/dashboard')).toBe('/login')
    expect(getRedirectPath(false, null, '/client/calendar')).toBe('/login')
  })

  it('permette utente non autenticato su /login e /register', () => {
    expect(getRedirectPath(false, null, '/login')).toBeNull()
    expect(getRedirectPath(false, null, '/register')).toBeNull()
  })

  it('reindirizza freelancer autenticato da auth routes a /dashboard', () => {
    expect(getRedirectPath(true, 'freelancer', '/login')).toBe('/dashboard')
    expect(getRedirectPath(true, 'freelancer', '/register')).toBe('/dashboard')
  })

  it('reindirizza client autenticato da auth routes a /client/calendar', () => {
    expect(getRedirectPath(true, 'client', '/login')).toBe('/client/calendar')
    expect(getRedirectPath(true, 'client', '/register')).toBe('/client/calendar')
  })

  it('reindirizza client da route freelancer a /client/calendar', () => {
    expect(getRedirectPath(true, 'client', '/dashboard')).toBe('/client/calendar')
    expect(getRedirectPath(true, 'client', '/clients')).toBe('/client/calendar')
  })

  it('reindirizza freelancer da route client a /dashboard', () => {
    expect(getRedirectPath(true, 'freelancer', '/client/calendar')).toBe('/dashboard')
  })

  it('permette freelancer su route freelancer', () => {
    expect(getRedirectPath(true, 'freelancer', '/dashboard')).toBeNull()
    expect(getRedirectPath(true, 'freelancer', '/clients')).toBeNull()
  })

  it('permette client su route client', () => {
    expect(getRedirectPath(true, 'client', '/client/calendar')).toBeNull()
    expect(getRedirectPath(true, 'client', '/client/posts/123')).toBeNull()
  })
})
```

- [ ] **Step 2: Esegui il test — deve fallire**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/auth/redirect.test.ts
```

Output atteso: FAIL — `getRedirectPath` non esiste.

- [ ] **Step 3: Implementa la funzione**

```typescript
// src/lib/auth/redirect.ts
import type { Role } from '../types'

export function getRedirectPath(
  isAuthenticated: boolean,
  role: Role | null,
  pathname: string
): string | null {
  const isAuthRoute = pathname === '/login' || pathname === '/register'
  const isClientRoute = pathname.startsWith('/client')
  const isFreelancerRoute = !isAuthRoute && !isClientRoute && pathname !== '/'

  if (!isAuthenticated && !isAuthRoute) return '/login'

  if (isAuthenticated && isAuthRoute) {
    return role === 'client' ? '/client/calendar' : '/dashboard'
  }

  if (isAuthenticated && isClientRoute && role !== 'client') return '/dashboard'

  if (isAuthenticated && isFreelancerRoute && role === 'client') return '/client/calendar'

  return null
}
```

- [ ] **Step 4: Esegui il test — deve passare**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/auth/redirect.test.ts
```

Output atteso: PASS — 8 test passati.

- [ ] **Step 5: Commit**

```bash
git add src/lib/auth/redirect.ts src/test/auth/redirect.test.ts
git commit -m "feat: add auth redirect logic with unit tests"
```

---

## Task 6: Middleware

**File:**
- Crea: `src/middleware.ts`

- [ ] **Step 1: Crea il middleware**

```typescript
// src/middleware.ts
import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { getRedirectPath } from '@/lib/auth/redirect'
import type { Role } from '@/lib/types'

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // Refresh sessione — non rimuovere
  const { data: { user } } = await supabase.auth.getUser()

  let role: Role | null = null
  if (user) {
    const { data } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single()
    role = (data?.role as Role) ?? null
  }

  const redirect = getRedirectPath(!!user, role, request.nextUrl.pathname)
  if (redirect) {
    return NextResponse.redirect(new URL(redirect, request.url))
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
```

- [ ] **Step 2: Verifica TypeScript**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit
```

Output atteso: nessun errore.

- [ ] **Step 3: Commit**

```bash
git add src/middleware.ts
git commit -m "feat: add auth middleware with role-based route protection"
```

---

## Task 7: LoginForm + test

**File:**
- Crea: `src/components/auth/LoginForm.tsx`
- Crea: `src/test/auth/LoginForm.test.tsx`

- [ ] **Step 1: Scrivi il test (TDD — deve fallire)**

```typescript
// src/test/auth/LoginForm.test.tsx
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import LoginForm from '@/components/auth/LoginForm'

const mockPush = vi.fn()
const mockRefresh = vi.fn()

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, refresh: mockRefresh }),
}))

const mockSignIn = vi.fn()
const mockGetUser = vi.fn()
const mockFrom = vi.fn()

vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    auth: {
      signInWithPassword: mockSignIn,
      getUser: mockGetUser,
    },
    from: mockFrom,
  }),
}))

beforeEach(() => {
  vi.clearAllMocks()
})

describe('LoginForm', () => {
  it('mostra i campi email e password', () => {
    render(<LoginForm />)
    expect(screen.getByLabelText('Email')).toBeDefined()
    expect(screen.getByLabelText('Password')).toBeDefined()
    expect(screen.getByRole('button', { name: 'Accedi' })).toBeDefined()
  })

  it('mostra errore con credenziali errate', async () => {
    mockSignIn.mockResolvedValue({ error: { message: 'Invalid credentials' } })

    render(<LoginForm />)
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'test@test.com' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'sbagliata' } })
    fireEvent.click(screen.getByRole('button', { name: 'Accedi' }))

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toBe('Email o password non corretti.')
    })
  })

  it('reindirizza freelancer a /dashboard', async () => {
    mockSignIn.mockResolvedValue({ error: null })
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-1' } } })
    mockFrom.mockReturnValue({
      select: () => ({
        eq: () => ({
          single: () => Promise.resolve({ data: { role: 'freelancer' } }),
        }),
      }),
    })

    render(<LoginForm />)
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'f@test.com' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'pass123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Accedi' }))

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/dashboard')
    })
  })

  it('reindirizza client a /client/calendar', async () => {
    mockSignIn.mockResolvedValue({ error: null })
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-2' } } })
    mockFrom.mockReturnValue({
      select: () => ({
        eq: () => ({
          single: () => Promise.resolve({ data: { role: 'client' } }),
        }),
      }),
    })

    render(<LoginForm />)
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'c@test.com' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'pass123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Accedi' }))

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/client/calendar')
    })
  })
})
```

- [ ] **Step 2: Esegui il test — deve fallire**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/auth/LoginForm.test.tsx
```

Output atteso: FAIL — `LoginForm` non trovato.

- [ ] **Step 3: Implementa LoginForm**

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

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label htmlFor="email" className="text-sm font-medium text-[var(--text-primary)]">
          Email
        </label>
        <input
          id="email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="tu@esempio.com"
          className="rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="password" className="text-sm font-medium text-[var(--text-primary)]">
          Password
        </label>
        <input
          id="password"
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          className="rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
        />
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="rounded-[9999px] bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-50"
      >
        {loading ? 'Accesso...' : 'Accedi'}
      </button>
    </form>
  )
}
```

- [ ] **Step 4: Esegui i test — devono passare**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/auth/LoginForm.test.tsx
```

Output atteso: PASS — 4 test passati.

- [ ] **Step 5: Commit**

```bash
git add src/components/auth/LoginForm.tsx src/test/auth/LoginForm.test.tsx
git commit -m "feat: add LoginForm component with tests"
```

---

## Task 8: RegisterForm

**File:**
- Crea: `src/components/auth/RegisterForm.tsx`

- [ ] **Step 1: Implementa RegisterForm**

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

    // 1. Crea account auth con nome nei metadati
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

    // 2. Inserisci il profilo con ruolo freelancer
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

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label htmlFor="name" className="text-sm font-medium text-[var(--text-primary)]">
          Nome
        </label>
        <input
          id="name"
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Mario Rossi"
          className="rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="email" className="text-sm font-medium text-[var(--text-primary)]">
          Email
        </label>
        <input
          id="email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="tu@esempio.com"
          className="rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="password" className="text-sm font-medium text-[var(--text-primary)]">
          Password
        </label>
        <input
          id="password"
          type="password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Minimo 8 caratteri"
          className="rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
        />
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="rounded-[9999px] bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-50"
      >
        {loading ? 'Registrazione...' : 'Crea account'}
      </button>
    </form>
  )
}
```

- [ ] **Step 2: Verifica TypeScript**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit
```

Output atteso: nessun errore.

- [ ] **Step 3: Commit**

```bash
git add src/components/auth/RegisterForm.tsx
git commit -m "feat: add RegisterForm component"
```

---

## Task 9: Pagine auth (layout + login + register)

**File:**
- Crea: `src/app/(auth)/layout.tsx`
- Crea: `src/app/(auth)/login/page.tsx`
- Crea: `src/app/(auth)/register/page.tsx`

- [ ] **Step 1: Crea il layout auth**

```tsx
// src/app/(auth)/layout.tsx
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--background)] px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-semibold text-[var(--text-primary)]">IdeaFlow</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">Social media management</p>
        </div>
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-sm">
          {children}
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Crea la pagina di login**

```tsx
// src/app/(auth)/login/page.tsx
import Link from 'next/link'
import LoginForm from '@/components/auth/LoginForm'

export default function LoginPage() {
  return (
    <>
      <h2 className="mb-6 text-lg font-semibold text-[var(--text-primary)]">Accedi</h2>
      <LoginForm />
      <p className="mt-4 text-center text-sm text-[var(--text-muted)]">
        Non hai un account?{' '}
        <Link
          href="/register"
          className="font-medium text-[var(--accent)] hover:text-[var(--accent-hover)]"
        >
          Registrati
        </Link>
      </p>
    </>
  )
}
```

- [ ] **Step 3: Crea la pagina di registrazione**

```tsx
// src/app/(auth)/register/page.tsx
import Link from 'next/link'
import RegisterForm from '@/components/auth/RegisterForm'

export default function RegisterPage() {
  return (
    <>
      <h2 className="mb-6 text-lg font-semibold text-[var(--text-primary)]">Crea account</h2>
      <RegisterForm />
      <p className="mt-4 text-center text-sm text-[var(--text-muted)]">
        Hai già un account?{' '}
        <Link
          href="/login"
          className="font-medium text-[var(--accent)] hover:text-[var(--accent-hover)]"
        >
          Accedi
        </Link>
      </p>
    </>
  )
}
```

- [ ] **Step 4: Avvia il dev server e verifica manualmente**

```bash
cd /Users/trilligianni/ideaflow && npm run dev
```

Apri `http://localhost:3000/login` — deve mostrare il form di login centrato con design Terra di Siena.
Apri `http://localhost:3000/register` — deve mostrare il form di registrazione.
Naviga su `http://localhost:3000/dashboard` senza essere autenticato — deve reindirizzare a `/login`.

Ferma il server con `Ctrl+C`.

- [ ] **Step 5: Commit**

```bash
git add src/app/\(auth\)/
git commit -m "feat: add auth pages (login, register) with layout"
```

---

## Task 10: Layout protetti (freelancer + client) e placeholder

**File:**
- Crea: `src/app/(freelancer)/layout.tsx`
- Crea: `src/app/(freelancer)/dashboard/page.tsx`
- Crea: `src/app/client/layout.tsx`
- Crea: `src/app/client/calendar/page.tsx`

- [ ] **Step 1: Crea il layout freelancer**

```tsx
// src/app/(freelancer)/layout.tsx
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export default async function FreelancerLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('users')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'freelancer') redirect('/client/calendar')

  return (
    <div className="flex min-h-screen bg-[var(--background)]">
      {/* Sidebar — implementata in Piano 2 */}
      <main className="flex-1 p-8">{children}</main>
    </div>
  )
}
```

- [ ] **Step 2: Crea il placeholder dashboard**

```tsx
// src/app/(freelancer)/dashboard/page.tsx
export default function DashboardPage() {
  return (
    <div>
      <h1 className="text-2xl font-semibold text-[var(--text-primary)]">Dashboard</h1>
      <p className="mt-2 text-sm text-[var(--text-muted)]">
        Panoramica — implementata in Piano 2.
      </p>
    </div>
  )
}
```

- [ ] **Step 3: Crea il layout client**

```tsx
// src/app/client/layout.tsx
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export default async function ClientLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('users')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'client') redirect('/dashboard')

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <header className="border-b border-[var(--border)] bg-[var(--surface)] px-6 py-4">
        <span className="text-lg font-semibold text-[var(--text-primary)]">IdeaFlow</span>
      </header>
      <main className="p-8">{children}</main>
    </div>
  )
}
```

- [ ] **Step 4: Crea il placeholder calendario cliente**

```tsx
// src/app/client/calendar/page.tsx
export default function ClientCalendarPage() {
  return (
    <div>
      <h1 className="text-2xl font-semibold text-[var(--text-primary)]">Calendario</h1>
      <p className="mt-2 text-sm text-[var(--text-muted)]">
        Post da approvare — implementato in Piano 3.
      </p>
    </div>
  )
}
```

- [ ] **Step 5: Commit**

```bash
git add src/app/\(freelancer\)/ src/app/client/
git commit -m "feat: add protected layouts and placeholder pages"
```

---

## Task 11: Home page con redirect

**File:**
- Modifica: `src/app/page.tsx`

- [ ] **Step 1: Sostituisci la home page**

```tsx
// src/app/page.tsx
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { Role } from '@/lib/types'

export default async function HomePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('users')
    .select('role')
    .eq('id', user.id)
    .single()

  const role = profile?.role as Role
  redirect(role === 'client' ? '/client/calendar' : '/dashboard')
}
```

- [ ] **Step 2: Verifica TypeScript + test finali**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit && npx vitest run
```

Output atteso: nessun errore TypeScript. Tutti i test passano.

- [ ] **Step 3: Test manuale end-to-end**

```bash
cd /Users/trilligianni/ideaflow && npm run dev
```

Flusso da testare:
1. `http://localhost:3000` → reindirizza a `/login` (non autenticato)
2. `http://localhost:3000/register` → form visibile, compila e invia → vai a `/dashboard`
3. `http://localhost:3000/login` → form visibile, accedi → vai a `/dashboard`
4. `http://localhost:3000/client/calendar` → reindirizza a `/dashboard` (ruolo freelancer)

Ferma il server con `Ctrl+C`.

- [ ] **Step 4: Commit finale**

```bash
git add src/app/page.tsx
git commit -m "feat: home page redirects based on auth and role"
```

---

## Riepilogo Piano 1

Al termine di questo piano l'app ha:
- Schema DB completo con 6 tabelle e RLS attiva su Supabase
- Tipi TypeScript condivisi
- Client Supabase per browser e server
- Middleware che protegge tutte le route e reindirizza per ruolo
- Pagine `/login` e `/register` funzionanti
- Layout protetti per freelancer e client
- 12 test unitari passanti (8 redirect + 4 LoginForm)

**Prossimo passo:** Piano 2 — Freelancer core (workspace switcher, calendario, editor post).
