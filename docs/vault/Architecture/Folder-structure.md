---
type: architecture
tags: [architecture, codebase, organization]
---

# Folder structure

```
ideaflow/
├── src/
│   ├── app/                          # Next.js App Router
│   │   ├── (auth)/                   # route group: login, register
│   │   │   ├── layout.tsx            # hero split-screen
│   │   │   ├── login/page.tsx
│   │   │   └── register/page.tsx     # supporta ?role=client&email=
│   │   ├── (freelancer)/             # route group: admin area
│   │   │   ├── layout.tsx            # sidebar + topbar + guard role
│   │   │   ├── dashboard/page.tsx    # stats + charts
│   │   │   ├── calendar/page.tsx
│   │   │   ├── clients/page.tsx      # workspaces + associa client
│   │   │   ├── chat/[workspaceId]/page.tsx
│   │   │   ├── ideas/page.tsx
│   │   │   ├── appointments/page.tsx
│   │   │   ├── posts/
│   │   │   │   ├── new/page.tsx
│   │   │   │   └── [id]/
│   │   │   │       ├── page.tsx       # ★ detail view freelancer
│   │   │   │       └── edit/page.tsx
│   │   │   └── media-test/page.tsx    # demo pipeline
│   │   ├── client/                    # area cliente (guard role)
│   │   │   ├── layout.tsx             # header + bell
│   │   │   ├── calendar/page.tsx      # ★ spazio cliente (approval hub)
│   │   │   ├── chat/page.tsx
│   │   │   ├── ideas/page.tsx
│   │   │   └── appointments/page.tsx
│   │   ├── api/
│   │   │   ├── media/
│   │   │   │   ├── upload/route.ts    # pipeline media
│   │   │   │   └── signed-url/route.ts
│   │   │   └── posts/[id]/route.ts    # DELETE
│   │   ├── layout.tsx                 # RootLayout + BackgroundDecor + Toast
│   │   ├── page.tsx                   # redirect by role
│   │   └── globals.css                # tokens + pattern + animations
│   ├── components/
│   │   ├── auth/                      # LoginForm, RegisterForm
│   │   ├── calendar/                  # CalendarView, CalendarDay
│   │   ├── chat/                      # MessageList, MessageForm, UnreadBadge
│   │   ├── client/                    # PostApprovalCard
│   │   ├── dashboard/                 # ActivityChart, PlatformDonut, StatusBars
│   │   ├── ideas/                     # IdeaForm, IdeaCard (con delete)
│   │   ├── layout/                    # Sidebar, TopBar, WorkspaceSwitcher, BackgroundDecor
│   │   ├── media/                     # MediaUploader, MediaThumbnail
│   │   ├── notifications/             # NotificationBell (realtime)
│   │   ├── posts/                     # PostEditor, PostActions, PostStatusBadge, PlatformTabs
│   │   ├── ui/                        # Toast provider
│   │   └── workspace/                 # WorkspaceForm, AssignClientForm, ClientPicker
│   ├── lib/
│   │   ├── auth/                      # redirect logic, signOut action
│   │   ├── chat/                      # queries + actions messaggi
│   │   ├── ideas/                     # queries + actions + delete
│   │   ├── media/                     # paths, validators, pipeline, upload, actions, queries
│   │   ├── notifications/             # queries + mark read actions
│   │   ├── posts/                     # queries, client-queries, actions, approval-actions
│   │   ├── appointments/              # queries + actions slots
│   │   ├── supabase/                  # client.ts (browser), server.ts (SSR)
│   │   ├── workspace/                 # queries, actions, cookies
│   │   ├── types.ts                   # domain types + costanti
│   │   └── database.types.ts          # auto-generato da MCP/CLI
│   ├── proxy.ts                       # ex middleware.ts (Next 16)
│   └── test/                          # vitest specs per componenti
├── supabase/
│   └── migrations/                    # 010 files NNN_name.sql
├── docs/
│   ├── superpowers/                   # piani + spec storici
│   └── vault/                         # ★ questa knowledge base
├── public/
├── .mcp.json                          # config Supabase MCP
├── .env.local                         # NEXT_PUBLIC_SUPABASE_URL + ANON_KEY
└── package.json
```

## Convenzioni

- **Server Actions**: sempre in `src/lib/<dominio>/actions.ts` con direttiva `'use server'`.
- **Queries** (read-only): `src/lib/<dominio>/queries.ts` — ritornano tipi tipizzati.
- **Types**:
  - Domain types in `src/lib/types.ts` (hand-curated, stabili)
  - Raw DB types in `src/lib/database.types.ts` (auto-generato, NON editare)
- **Route handlers** (file upload, signed URLs): `src/app/api/...` con `runtime = 'nodejs'`.
- **Page.tsx** (Server Component default), `Client.tsx` (Client Component figlio) quando serve `'use client'`.

## Collegati
- [[Architecture/Stack]]
- [[Architecture/Data-model]]
