---
type: operation
tags: [operations, troubleshooting, bugs]
---

# Troubleshooting

## Auth

### "An unexpected response was received from the server" su signOut
- Causa: proxy Next 16 conflittava con redirect Server Action
- Fix: già applicato, proxy skippa POST con header `next-action`
- Riferimento: [[Decisions/2026-04-20-proxy-skip-server-actions]]

### Registrazione cliente → ruolo sempre "freelancer"
- Causa: form non passava `role` in `signUp.options.data`, trigger cadeva in fallback
- Fix: `data: { name, role }` + safety-net update
- Riferimento: [[Decisions/2026-04-20-role-from-metadata]]

### "Profilo non creato. Riprova"
- Causa: insert manuale collideva con trigger `handle_new_user`
- Fix: rimosso manual insert, lasciato solo il trigger
- Se email già usata → errore supabase signUp "User already registered"

### "Una parte seguita da '@' non deve contenere il simbolo ' '"
- Causa: `+` in query string interpretato come spazio
- Fix client-side: `rawEmail.replace(/ /g, '+')`
- Link corretto: `/register?email=user%2Balias@gmail.com` (encodato)

## RLS

### `getWorkspaceMembers` restituisce vuoto dopo associazione
- Causa: RLS `users_own` non permette al freelancer di leggere altri users
- Fix: policy `users_freelancer_read_members` ([[Migrations/008-users-freelancer-read-members]])

### `assignClient` non trova email esistente
- Stessa causa sopra (RLS)
- Fix: RPC `find_user_by_email` SECURITY DEFINER ([[Migrations/006-find-user-rpc]])

### `deleteIdea` fallisce silente
- Causa: policy DELETE mancante su `video_ideas`
- Fix: 2 policy ([[Migrations/009-ideas-delete-policies]])

## Media

### Upload fallisce con 413 / body too large
- Causa: Vercel Function limiti body (4.5MB Hobby, 100MB Pro)
- Fix production: signed upload URL pattern (TODO Roadmap item 12)

### "Body multipart non valido" 400
- Causa storica: proxy.ts intercettava POST API e corrompeva body stream
- Fix: matcher proxy esclude `api/*` ([[Decisions/2026-04-20-proxy-skip-server-actions]])

### "[storage_main] The object exceeded the maximum allowed size"
- Causa: **global project storage limit** Supabase (50MB hard cap free tier, NON modificabile senza upgrade Pro 25€/mese)
- Fix definitivo (free tier permanente): pipeline ricomprime video sempre con strategia adattiva 1080p→720p→480p, target output ≤45MB
- Validators client: video max 200MB pre-compress, immagini max 30MB
- Vedi [[Decisions/2026-04-20-free-tier-storage-strategy]]

### "[compress] Video troppo grande anche dopo compressione 480p CRF32"
- Causa: video sorgente troppo lungo o ad altissima complessità → anche 480p CRF32 non basta
- Soluzione utente: ridurre durata video o pre-comprimere con tool desktop (HandBrake)

### "[size_check] File X MB supera il limite 45 MB Supabase Storage free tier"
- Causa: Safety check post-pipeline. Compress non ha portato sotto target.
- Stessa soluzione di sopra

### "Estensione non valida: compressed.mp4"
- Causa: passavo `"compressed.mp4"` come `ext` a `buildTempPath`, regex rifiutava il `.`
- Fix: nuovo helper `buildIntermediateTempPath(mediaId, suffix, ext)` con validazione separata

### ffmpeg/exiftool non trovati
- `brew install ffmpeg exiftool`
- Verifica: `which ffmpeg exiftool`

### Thumbnail non appare
- Check `/api/media/signed-url?path=...` response
- RLS storage.objects deve permettere workspace member SELECT

## Next.js 16 specifico

### Middleware non funziona
- Rinominato a `proxy.ts` (stessa signature con `export function proxy`)
- File in `src/proxy.ts` (root src)

### `params is async` warnings
- In Next 16 `searchParams` e `params` sono `Promise<T>` → `await`
- `const p = await params` prima di accedere

## Dev server

### Cambi UI non si vedono
- `Ctrl+C` + `npm run dev` per ricaricare fonts/CSS tokens
- Se solo component: HMR dovrebbe bastare

### Migration applicata ma Supabase CLI non la vede
- MCP `apply_migration` scrive in `supabase_migrations.schema_migrations`
- Se hai usato dashboard SQL Editor non viene tracciato
- Verifica: `list_migrations()` MCP

## Test

### "Cannot find name 'describe'"
- 67 errori non bloccanti, runtime OK
- Fix opzionale: `tsconfig.json` aggiungere `"types": ["vitest/globals"]`

## UI

### Dropdown menu nascosto / illeggibile dietro altro contenuto
- **Causa**: TopBar usa `backdrop-blur-xl` che crea nuovo **stacking context**. Un dropdown con `z-20` al suo interno può finire sotto elementi con `z-index` più alto (es. NotificationBell dropdown `z-50`).
- **Fix**: allineare i dropdown del TopBar a `z-50` per il menu e `z-40` per il backdrop (pattern NotificationBell).
- **Checklist per nuovi dropdown nel TopBar**:
  - Menu: `z-50`
  - Backdrop: `z-40`
  - `bg-[var(--surface-2)]` + `backdrop-blur-xl` per opacità visiva
  - Aggiungi `aria-expanded`, `aria-haspopup="menu"`, `aria-controls`, `role="menu"`
  - Esc chiude + restituisce focus a trigger
- **Riferimento**: commit `7cbf151` (WorkspaceSwitcher fix)

## Collegati
- [[Operations/Development]]
- [[Features/Auth]]
- [[Architecture/RLS-policies]]
