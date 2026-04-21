---
type: decision
tags: [decision, nextjs, proxy]
date: 2026-04-20
status: accepted
---

# Proxy skip Server Actions

## Problema
In Next 16, `middleware.ts` rinominato `proxy.ts`. Il proxy gira su **ogni** request, incluse le Server Action POST. Conflitto: dopo `signOut` la Server Action fa `redirect('/login')`, ma il proxy vede sessione morta, calcola anche lui un redirect → risposta doppia → browser: *"An unexpected response was received from the server"*.

## Decisione
Il proxy **skippa la logica di redirect** quando la request è una Server Action (header `next-action` presente + method POST):

```ts
const isServerAction =
  request.method === 'POST' && request.headers.has('next-action')
if (isServerAction) {
  return supabaseResponse
}
```

Mantiene il refresh cookie sessione (necessario) ma lascia la Server Action fare il proprio redirect.

## Conseguenze
- signOut funziona correttamente
- Altri Server Actions non intercettati
- Authorization check: rimangono a livello RLS + layout guards (già presenti)

## Collegati
- [[Features/Auth]]
- `src/proxy.ts`
