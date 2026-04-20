# Piano 4B — Chat Asincrona

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Messaggistica asincrona tra freelancer e cliente per ogni workspace. Badge in tempo reale nella Sidebar via Supabase Realtime. Il freelancer vede la lista di tutti i workspace con preview dell'ultimo messaggio; il cliente vede solo il thread con il suo freelancer.

**Architecture:** Server Actions (`sendMessage`, `markAsRead`) + server-side queries (`getMessages`, `getTotalUnreadCount`). Il badge usa un componente client `UnreadBadge` che si sottoscrive a Supabase Realtime per INSERT e incrementa il contatore locale. La Sidebar riceve il conteggio iniziale + workspaceIds come props dal FreelancerLayout (server component).

**Prerequisites:** Piano 4A completato — tabella `messages` e RLS già presenti; tipi `Message` già definiti.

**Tech Stack:** Next.js App Router, Supabase Realtime (`@supabase/ssr` browser client), Vitest + @testing-library/react, Lucide React

---

## File Structure

| File | Azione | Responsabilità |
|------|--------|----------------|
| `src/lib/chat/queries.ts` | Create | `getMessages`, `getTotalUnreadCount`, `getWorkspacesWithLastMessage` |
| `src/lib/chat/actions.ts` | Create | `sendMessage`, `markAsRead` (Server Actions) |
| `src/components/chat/MessageList.tsx` | Create | Lista messaggi con allineamento left/right |
| `src/components/chat/MessageForm.tsx` | Create | Form invio messaggio con stato di loading |
| `src/components/chat/UnreadBadge.tsx` | Create | Badge con subscribe Realtime |
| `src/app/(freelancer)/chat/page.tsx` | Create | Lista workspace con anteprima e conteggio non letti |
| `src/app/(freelancer)/chat/[workspaceId]/page.tsx` | Create | Thread chat freelancer |
| `src/app/client/chat/page.tsx` | Create | Thread chat cliente |
| `src/app/(freelancer)/layout.tsx` | Modify | Fetcha unreadCount + workspaceIds, li passa a Sidebar |
| `src/components/layout/Sidebar.tsx` | Modify | Accetta props badge + renderizza UnreadBadge su Chat |
| `src/test/chat/MessageForm.test.tsx` | Create | Test form invio |
| `src/test/chat/MessageList.test.tsx` | Create | Test lista messaggi |

---

### Task 1: lib/chat/queries.ts

**Files:**
- Create: `src/lib/chat/queries.ts`

- [ ] **Step 1: Scrivere il file**

```typescript
// src/lib/chat/queries.ts
import { createClient } from '@/lib/supabase/server'
import type { Message, Workspace } from '@/lib/types'

export async function getMessages(workspaceId: string): Promise<Message[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('messages')
    .select('*')
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: true })
  return (data ?? []) as Message[]
}

export async function getUnreadCount(workspaceId: string): Promise<number> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return 0

  const { count } = await supabase
    .from('messages')
    .select('id', { count: 'exact', head: true })
    .eq('workspace_id', workspaceId)
    .neq('sender_id', user.id)
    .is('read_at', null)

  return count ?? 0
}

export async function getTotalUnreadCount(): Promise<number> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return 0

  const { count } = await supabase
    .from('messages')
    .select('id', { count: 'exact', head: true })
    .neq('sender_id', user.id)
    .is('read_at', null)

  return count ?? 0
}

interface WorkspacePreview extends Workspace {
  lastMessage: Message | null
  unreadCount: number
}

export async function getWorkspacesWithLastMessage(
  workspaceIds: string[]
): Promise<WorkspacePreview[]> {
  if (workspaceIds.length === 0) return []

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return []

  const { data: workspaces } = await supabase
    .from('workspaces')
    .select('*')
    .in('id', workspaceIds)
    .order('created_at', { ascending: true })

  if (!workspaces) return []

  const previews = await Promise.all(
    workspaces.map(async (ws) => {
      const { data: msgs } = await supabase
        .from('messages')
        .select('*')
        .eq('workspace_id', ws.id)
        .order('created_at', { ascending: false })
        .limit(1)

      const { count } = await supabase
        .from('messages')
        .select('id', { count: 'exact', head: true })
        .eq('workspace_id', ws.id)
        .neq('sender_id', user.id)
        .is('read_at', null)

      return {
        ...(ws as Workspace),
        lastMessage: (msgs?.[0] ?? null) as Message | null,
        unreadCount: count ?? 0,
      }
    })
  )

  return previews
}
```

- [ ] **Step 2: Type check**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit 2>&1 | head -20
```

Expected: nessun errore.

- [ ] **Step 3: Commit**

```bash
git add src/lib/chat/queries.ts
git commit -m "feat: add chat queries (getMessages, getTotalUnreadCount, getWorkspacesWithLastMessage)"
```

---

### Task 2: lib/chat/actions.ts

**Files:**
- Create: `src/lib/chat/actions.ts`

- [ ] **Step 1: Scrivere il file**

```typescript
// src/lib/chat/actions.ts
'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export async function sendMessage(workspaceId: string, content: string): Promise<void> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Non autenticato')

  const { error } = await supabase
    .from('messages')
    .insert({ workspace_id: workspaceId, sender_id: user.id, content: content.trim() })

  if (error) throw error

  revalidatePath(`/chat/${workspaceId}`)
  revalidatePath('/client/chat')
  revalidatePath('/chat')
}

export async function markAsRead(workspaceId: string): Promise<void> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return

  await supabase
    .from('messages')
    .update({ read_at: new Date().toISOString() })
    .eq('workspace_id', workspaceId)
    .neq('sender_id', user.id)
    .is('read_at', null)

  revalidatePath(`/chat/${workspaceId}`)
  revalidatePath('/client/chat')
  revalidatePath('/chat')
}
```

- [ ] **Step 2: Type check**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit 2>&1 | head -20
```

Expected: nessun errore.

- [ ] **Step 3: Commit**

```bash
git add src/lib/chat/actions.ts
git commit -m "feat: add sendMessage and markAsRead server actions"
```

---

### Task 3: MessageList component + test

**Files:**
- Create: `src/components/chat/MessageList.tsx`
- Create: `src/test/chat/MessageList.test.tsx`

- [ ] **Step 1: Write the failing test**

```tsx
// src/test/chat/MessageList.test.tsx
import { render, screen } from '@testing-library/react'
import MessageList from '@/components/chat/MessageList'
import type { Message } from '@/lib/types'

const BASE: Message = {
  id: '1',
  workspace_id: 'ws-1',
  sender_id: 'user-1',
  content: 'Ciao!',
  read_at: null,
  created_at: '2026-04-15T10:00:00Z',
}

describe('MessageList', () => {
  it('mostra messaggio vuoto quando non ci sono messaggi', () => {
    render(<MessageList messages={[]} currentUserId="user-1" />)
    expect(screen.getByText(/Nessun messaggio/i)).toBeInTheDocument()
  })

  it('allinea a destra i messaggi propri', () => {
    render(<MessageList messages={[BASE]} currentUserId="user-1" />)
    const wrapper = screen.getByText('Ciao!').closest('[class*="justify-end"]')
    expect(wrapper).toBeInTheDocument()
  })

  it('allinea a sinistra i messaggi altrui', () => {
    const msg: Message = { ...BASE, sender_id: 'user-2' }
    render(<MessageList messages={[msg]} currentUserId="user-1" />)
    const wrapper = screen.getByText('Ciao!').closest('[class*="justify-start"]')
    expect(wrapper).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run test to confirm it fails**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/chat/MessageList.test.tsx 2>&1
```

Expected: FAIL — `MessageList` not found.

- [ ] **Step 3: Write the component**

```tsx
// src/components/chat/MessageList.tsx
'use client'

import type { Message } from '@/lib/types'

interface Props {
  messages: Message[]
  currentUserId: string
}

export default function MessageList({ messages, currentUserId }: Props) {
  if (messages.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-[var(--text-muted)]">
        Nessun messaggio. Scrivi qualcosa!
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {messages.map((msg) => {
        const isOwn = msg.sender_id === currentUserId
        return (
          <div key={msg.id} className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[70%] rounded-[12px] px-4 py-2 text-sm ${
                isOwn ? 'text-white' : 'bg-[var(--surface-2)] text-[var(--text-primary)]'
              }`}
              style={
                isOwn
                  ? { background: 'linear-gradient(135deg, var(--accent), var(--accent-dark))' }
                  : {}
              }
            >
              <p>{msg.content}</p>
              <p
                className={`mt-0.5 text-[10px] ${
                  isOwn ? 'text-white/60' : 'text-[var(--text-muted)]'
                }`}
              >
                {new Date(msg.created_at).toLocaleTimeString('it-IT', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>
          </div>
        )
      })}
    </div>
  )
}
```

- [ ] **Step 4: Run test to confirm it passes**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/chat/MessageList.test.tsx 2>&1
```

Expected: 3 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/chat/MessageList.tsx src/test/chat/MessageList.test.tsx
git commit -m "feat: add MessageList component with tests"
```

---

### Task 4: MessageForm component + test

**Files:**
- Create: `src/components/chat/MessageForm.tsx`
- Create: `src/test/chat/MessageForm.test.tsx`

- [ ] **Step 1: Write the failing test**

```tsx
// src/test/chat/MessageForm.test.tsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { vi } from 'vitest'
import MessageForm from '@/components/chat/MessageForm'

vi.mock('@/lib/chat/actions', () => ({
  sendMessage: vi.fn(),
}))

import { sendMessage } from '@/lib/chat/actions'

describe('MessageForm', () => {
  beforeEach(() => vi.clearAllMocks())

  it('disabilita il bottone se il campo è vuoto', () => {
    render(<MessageForm workspaceId="ws-1" />)
    expect(screen.getByRole('button')).toBeDisabled()
  })

  it('chiama sendMessage e svuota il campo', async () => {
    vi.mocked(sendMessage).mockResolvedValue(undefined)
    render(<MessageForm workspaceId="ws-1" />)

    fireEvent.change(screen.getByPlaceholderText(/Scrivi un messaggio/i), {
      target: { value: 'Ciao freelancer!' },
    })
    fireEvent.click(screen.getByRole('button'))

    await waitFor(() => {
      expect(sendMessage).toHaveBeenCalledWith('ws-1', 'Ciao freelancer!')
      expect(screen.getByPlaceholderText(/Scrivi un messaggio/i)).toHaveValue('')
    })
  })
})
```

- [ ] **Step 2: Run test to confirm it fails**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/chat/MessageForm.test.tsx 2>&1
```

Expected: FAIL — `MessageForm` not found.

- [ ] **Step 3: Write the component**

```tsx
// src/components/chat/MessageForm.tsx
'use client'

import { useState } from 'react'
import { Send } from 'lucide-react'
import { sendMessage } from '@/lib/chat/actions'

interface Props {
  workspaceId: string
}

export default function MessageForm({ workspaceId }: Props) {
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!content.trim()) return
    setLoading(true)
    try {
      await sendMessage(workspaceId, content)
      setContent('')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
      <input
        type="text"
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="Scrivi un messaggio..."
        className="flex-1 rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] transition-colors"
      />
      <button
        type="submit"
        disabled={loading || !content.trim()}
        className="cursor-pointer rounded-[8px] px-3 py-2 text-white transition-all disabled:opacity-50"
        style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent-dark))' }}
        aria-label="Invia"
      >
        <Send size={16} />
      </button>
    </form>
  )
}
```

- [ ] **Step 4: Run test to confirm it passes**

```bash
cd /Users/trilligianni/ideaflow && npx vitest run src/test/chat/MessageForm.test.tsx 2>&1
```

Expected: 2 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/chat/MessageForm.tsx src/test/chat/MessageForm.test.tsx
git commit -m "feat: add MessageForm component with tests"
```

---

### Task 5: UnreadBadge component (Realtime)

**Files:**
- Create: `src/components/chat/UnreadBadge.tsx`

- [ ] **Step 1: Scrivere il componente**

```tsx
// src/components/chat/UnreadBadge.tsx
'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'

interface Props {
  initialCount: number
  workspaceIds: string[]
  currentUserId: string
}

export default function UnreadBadge({ initialCount, workspaceIds, currentUserId }: Props) {
  const [count, setCount] = useState(initialCount)

  useEffect(() => {
    // Aggiorna count se initialCount cambia (dopo router.refresh)
    setCount(initialCount)
  }, [initialCount])

  useEffect(() => {
    if (workspaceIds.length === 0) return

    const supabase = createClient()
    const channel = supabase
      .channel('chat-unread')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        (payload) => {
          const msg = payload.new as { workspace_id: string; sender_id: string }
          if (workspaceIds.includes(msg.workspace_id) && msg.sender_id !== currentUserId) {
            setCount((c) => c + 1)
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [workspaceIds, currentUserId])

  if (count === 0) return null

  return (
    <span className="ml-auto min-w-[18px] rounded-[9999px] bg-red-500 px-1.5 py-0.5 text-center text-[10px] font-bold leading-none text-white">
      {count > 99 ? '99+' : count}
    </span>
  )
}
```

- [ ] **Step 2: Type check**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit 2>&1 | head -20
```

Expected: nessun errore.

- [ ] **Step 3: Commit**

```bash
git add src/components/chat/UnreadBadge.tsx
git commit -m "feat: add UnreadBadge with Supabase Realtime subscription"
```

---

### Task 6: Pagina /chat (lista workspace freelancer)

**Files:**
- Create: `src/app/(freelancer)/chat/page.tsx`

- [ ] **Step 1: Scrivere la pagina**

```tsx
// src/app/(freelancer)/chat/page.tsx
import Link from 'next/link'
import { MessageSquare } from 'lucide-react'
import { getWorkspaces } from '@/lib/workspace/queries'
import { getWorkspacesWithLastMessage } from '@/lib/chat/queries'

export default async function ChatPage() {
  const workspaces = await getWorkspaces()
  const workspaceIds = workspaces.map((w) => w.id)
  const previews = await getWorkspacesWithLastMessage(workspaceIds)

  return (
    <div className="max-w-2xl">
      <h1 className="mb-8 text-2xl font-semibold tracking-tight text-[var(--text-primary)] animate-mount">
        Chat
      </h1>

      {previews.length === 0 ? (
        <p className="text-sm text-[var(--text-muted)]">
          Nessun workspace. Crea un workspace nella pagina Clienti per iniziare.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {previews.map((ws, i) => (
            <li key={ws.id} className="animate-mount" style={{ animationDelay: `${i * 40}ms` }}>
              <Link
                href={`/chat/${ws.id}`}
                className="flex items-center gap-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-subtle)]"
              >
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px]"
                  style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent-dark))' }}
                >
                  <MessageSquare size={18} className="text-white" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[var(--text-primary)]">{ws.name}</p>
                  {ws.lastMessage ? (
                    <p className="truncate text-xs text-[var(--text-muted)]">
                      {ws.lastMessage.content}
                    </p>
                  ) : (
                    <p className="text-xs text-[var(--text-muted)]">Nessun messaggio</p>
                  )}
                </div>
                {ws.unreadCount > 0 && (
                  <span className="min-w-[20px] rounded-[9999px] bg-red-500 px-1.5 py-0.5 text-center text-[10px] font-bold text-white">
                    {ws.unreadCount}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
```

- [ ] **Step 2: Type check**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit 2>&1 | head -20
```

Expected: nessun errore.

- [ ] **Step 3: Commit**

```bash
git add src/app/(freelancer)/chat/page.tsx
git commit -m "feat: add /chat page with workspace list and message previews"
```

---

### Task 7: Pagina /chat/[workspaceId] (thread freelancer)

**Files:**
- Create: `src/app/(freelancer)/chat/[workspaceId]/page.tsx`

- [ ] **Step 1: Scrivere la pagina**

```tsx
// src/app/(freelancer)/chat/[workspaceId]/page.tsx
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getMessages, getTotalUnreadCount } from '@/lib/chat/queries'
import { markAsRead } from '@/lib/chat/actions'
import { getWorkspaces } from '@/lib/workspace/queries'
import MessageList from '@/components/chat/MessageList'
import MessageForm from '@/components/chat/MessageForm'

interface Props {
  params: Promise<{ workspaceId: string }>
}

export default async function ChatThreadPage({ params }: Props) {
  const { workspaceId } = await params

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) notFound()

  const workspaces = await getWorkspaces()
  const workspace = workspaces.find((w) => w.id === workspaceId)
  if (!workspace) notFound()

  const messages = await getMessages(workspaceId)

  // Marca come letti i messaggi non letti
  await markAsRead(workspaceId)

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <div className="animate-mount">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Chat — {workspace.name}
        </h1>
      </div>

      <div
        className="animate-mount flex flex-col gap-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4"
        style={{ animationDelay: '60ms' }}
      >
        <div className="min-h-[300px]">
          <MessageList messages={messages} currentUserId={user.id} />
        </div>
        <MessageForm workspaceId={workspaceId} />
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Type check**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit 2>&1 | head -20
```

Expected: nessun errore.

- [ ] **Step 3: Commit**

```bash
git add "src/app/(freelancer)/chat/[workspaceId]/page.tsx"
git commit -m "feat: add /chat/[workspaceId] thread page for freelancer"
```

---

### Task 8: Pagina /client/chat (thread cliente)

**Files:**
- Create: `src/app/client/chat/page.tsx`

- [ ] **Step 1: Scrivere la pagina**

```tsx
// src/app/client/chat/page.tsx
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getClientWorkspace } from '@/lib/workspace/queries'
import { getMessages } from '@/lib/chat/queries'
import { markAsRead } from '@/lib/chat/actions'
import MessageList from '@/components/chat/MessageList'
import MessageForm from '@/components/chat/MessageForm'

export default async function ClientChatPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const workspace = await getClientWorkspace()
  if (!workspace) {
    return (
      <div>
        <h1 className="text-2xl font-semibold text-[var(--text-primary)]">Chat</h1>
        <p className="mt-4 text-sm text-[var(--text-muted)]">
          Non sei ancora associato a un workspace. Contatta il tuo freelancer.
        </p>
      </div>
    )
  }

  const messages = await getMessages(workspace.id)
  await markAsRead(workspace.id)

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <div className="animate-mount">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">Chat</h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">Workspace: {workspace.name}</p>
      </div>

      <div
        className="animate-mount flex flex-col gap-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4"
        style={{ animationDelay: '60ms' }}
      >
        <div className="min-h-[300px]">
          <MessageList messages={messages} currentUserId={user.id} />
        </div>
        <MessageForm workspaceId={workspace.id} />
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Type check**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit 2>&1 | head -20
```

Expected: nessun errore.

- [ ] **Step 3: Commit**

```bash
git add src/app/client/chat/page.tsx
git commit -m "feat: add /client/chat page for client thread"
```

---

### Task 9: Badge Realtime in Sidebar

**Files:**
- Modify: `src/app/(freelancer)/layout.tsx`
- Modify: `src/components/layout/Sidebar.tsx`

- [ ] **Step 1: Aggiornare FreelancerLayout per passare dati badge**

```tsx
// src/app/(freelancer)/layout.tsx
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getWorkspaces } from '@/lib/workspace/queries'
import { getTotalUnreadCount } from '@/lib/chat/queries'
import Sidebar from '@/components/layout/Sidebar'
import TopBar from '@/components/layout/TopBar'

export default async function FreelancerLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('users')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'freelancer') redirect('/client/calendar')

  const [workspaces, chatUnread] = await Promise.all([
    getWorkspaces(),
    getTotalUnreadCount(),
  ])

  return (
    <div className="flex min-h-screen bg-[var(--background)]">
      <Sidebar
        chatUnread={chatUnread}
        workspaceIds={workspaces.map((w) => w.id)}
        currentUserId={user.id}
      />
      <div className="flex flex-1 flex-col overflow-hidden">
        <TopBar />
        <main className="flex-1 overflow-y-auto p-8">{children}</main>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Aggiornare Sidebar per accettare props badge e renderizzare UnreadBadge**

```tsx
// src/components/layout/Sidebar.tsx
'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Calendar,
  Users,
  MessageSquare,
  Lightbulb,
  CalendarCheck,
  LogOut,
} from 'lucide-react'
import { signOut } from '@/lib/auth/actions'
import UnreadBadge from '@/components/chat/UnreadBadge'

interface Props {
  chatUnread?: number
  workspaceIds?: string[]
  currentUserId?: string
}

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/calendar', label: 'Calendario', icon: Calendar },
  { href: '/clients', label: 'Clienti', icon: Users },
]

export default function Sidebar({ chatUnread = 0, workspaceIds = [], currentUserId = '' }: Props) {
  const pathname = usePathname()

  const linkClass = (href: string) => {
    const isActive = pathname === href || pathname.startsWith(href + '/')
    return `flex items-center gap-3 rounded-[8px] px-3 py-2 text-sm transition-colors cursor-pointer ${
      isActive
        ? 'bg-[var(--accent-subtle)] text-[var(--accent)] border-l-2 border-[var(--accent)]'
        : 'text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]'
    }`
  }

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

      {/* Nav principale */}
      <nav className="flex-1 px-2 flex flex-col gap-0.5">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className={linkClass(href)}>
            <Icon size={16} />
            {label}
          </Link>
        ))}

        {/* Separatore */}
        <div className="my-2 border-t border-[var(--border)]" />

        {/* Chat con badge Realtime */}
        <Link href="/chat" className={linkClass('/chat')}>
          <MessageSquare size={16} />
          Chat
          <UnreadBadge
            initialCount={chatUnread}
            workspaceIds={workspaceIds}
            currentUserId={currentUserId}
          />
        </Link>

        {/* Idee */}
        <Link href="/ideas" className={linkClass('/ideas')}>
          <Lightbulb size={16} />
          Idee
        </Link>

        {/* Appuntamenti */}
        <Link href="/appointments" className={linkClass('/appointments')}>
          <CalendarCheck size={16} />
          Appuntamenti
        </Link>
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

- [ ] **Step 3: Type check**

```bash
cd /Users/trilligianni/ideaflow && npx tsc --noEmit 2>&1 | head -20
```

Expected: nessun errore.

- [ ] **Step 4: Verificare in browser**

1. Aprire http://localhost:3000 come freelancer — la Chat nella Sidebar non mostra badge (0 messaggi).
2. Aprire in altra tab come cliente su http://localhost:3000/client/chat.
3. Il cliente invia un messaggio.
4. Il badge nella Sidebar del freelancer deve apparire in tempo reale senza reload.

- [ ] **Step 5: Commit**

```bash
git add src/app/(freelancer)/layout.tsx src/components/layout/Sidebar.tsx
git commit -m "feat: wire UnreadBadge in Sidebar with Realtime subscription"
```

---

## Self-Review Checklist

- [x] `getTotalUnreadCount` usa la RLS per filtrare solo i messaggi dei workspace dell'utente
- [x] `markAsRead` filtra per `sender_id != user.id` (solo messaggi ricevuti)
- [x] UnreadBadge non si monta se `workspaceIds` è vuoto (evita subscription inutili)
- [x] UnreadBadge filtra per `sender_id !== currentUserId` lato Realtime (non conta i propri messaggi)
- [x] Thread page chiama `markAsRead` al render — i messaggi vengono segnati come letti all'apertura
- [x] `router.refresh()` non necessario — `revalidatePath` nel markAsRead server action aggiorna il server e le props vengono ripassate al Sidebar dal FreelancerLayout
- [x] Client chat mostra messaggio amichevole se nessun workspace assegnato
- [x] Nessun placeholder nei code block
