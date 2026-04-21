---
type: operation
tags: [operations, testing, vitest]
---

# Testing

## Stack

- **Vitest 4.1** — runner
- **@testing-library/react 16** — component testing
- **jsdom** — DOM env
- Config: `vitest.config.ts`, setup: `src/test/setup.ts`

## Struttura test

```
src/test/
├── auth/
│   ├── LoginForm.test.tsx
│   └── redirect.test.ts
├── appointments/
│   ├── SlotForm.test.tsx
│   └── SlotList.test.tsx
├── calendar/CalendarView.test.tsx
├── chat/
│   ├── MessageForm.test.tsx
│   └── MessageList.test.tsx
├── ideas/
│   ├── IdeaCard.test.tsx
│   └── IdeaForm.test.tsx
├── media/
│   ├── paths.test.ts
│   └── validators.test.ts
├── posts/PostStatusBadge.test.tsx
└── workspace/AssignClientForm.test.tsx
```

## Stato attuale

- **16 test files**
- **75 test cases**
- **75 passing** ✅

## Pattern

### Mock next/navigation
```ts
vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }),
}))
```

### Mock Server Action
```ts
vi.mock('@/lib/posts/actions', () => ({
  createPost: vi.fn(),
}))
```

### Mock Supabase client
```ts
vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    auth: { signInWithPassword: vi.fn(), getUser: vi.fn() },
    from: vi.fn(),
  }),
}))
```

## Errori TypeScript noti (non bloccanti)

- 67 errori "Cannot find name 'describe|it|expect|beforeEach'" in `src/test/**`
- Causa: `tsconfig.json` manca `"types": ["vitest/globals"]`
- Runtime: vitest li inietta, quindi i test girano comunque
- Fix opzionale: aggiungere in tsconfig `"compilerOptions.types": ["vitest/globals"]`

## Comandi

```bash
npx vitest run              # one-shot
npx vitest                  # watch mode
npx vitest run src/test/media  # filtro folder
npx vitest --coverage       # coverage (richiede @vitest/coverage-v8)
```

## Non ancora testato

- Pipeline media (richiede ffmpeg/exiftool installati in CI)
- Server Actions (testate tramite components che le chiamano)
- Realtime notifications (richiede Supabase test env)
- Integration test RLS (richiede branch DB Supabase)

## Collegati
- [[Operations/Development]]
