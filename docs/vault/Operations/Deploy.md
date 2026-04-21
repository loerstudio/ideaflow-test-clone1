---
type: operation
tags: [operations, deploy, vercel]
---

# Deploy checklist

## Target
**Vercel** (Next.js 16 App Router nativo, Fluid Compute).

## Prerequisiti pre-deploy

- [ ] `npx tsc --noEmit` pulito (app code)
- [ ] `npx vitest run` tutti pass
- [ ] Migrations Supabase allineate tra local e production (se usato CLI `supabase db push`)
- [ ] `.env.example` aggiornato con tutte le variabili richieste

## Variabili d'ambiente (Vercel Dashboard)

| Var | Scope | Valore |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | all | URL progetto Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | all | Anon key (publishable) |
| `SUPABASE_SERVICE_ROLE_KEY` | server | Solo se userai admin API (non ancora) |

## Limite Fluid Compute

- Request body max **100 MB** su Pro (4.5 MB Hobby)
- Upload media > 100MB in production **non funziona** con attuale `/api/media/upload`
- TODO: refactor signed upload URL prima di ship

## Risorse esterne richieste

- ffmpeg / exiftool: **NON disponibili su Vercel Functions** di default
  - Opzioni:
    - Vercel Sandbox per binari custom (beta)
    - Supabase Edge Functions con Deno (alternative binarie)
    - **Signed upload URL + worker esterno** (consigliato): upload diretto a Storage, poi un worker (Fly.io / Railway / Vercel Cron con binarie) processa
- TODO decidere architettura media in production

## Storage

Bucket `media` già configurato in Supabase. RLS attiva. Cap 500MB. Signed URL TTL 10 min (hardcoded).

## Realtime

Table `notifications` in publication `supabase_realtime`. Nessuna config extra Vercel side.

## Configurazione Vercel

`vercel.json` o `vercel.ts` (raccomandato Next 16):
```ts
import { type VercelConfig } from '@vercel/config/v1'
export const config: VercelConfig = {
  framework: 'nextjs',
}
```

## Cron Jobs (futuri)

- `/api/cron/media-retention-cleanup` — soft delete media scaduti
- `/api/cron/publish-scheduled` — cambia status scheduled → published quando data supera scheduled_at

Configurabili in `vercel.ts`:
```ts
crons: [
  { path: '/api/cron/media-retention-cleanup', schedule: '0 3 * * *' },
]
```

## Post-deploy smoke test

- [ ] Login admin funziona
- [ ] Registrazione client via `?role=client` funziona
- [ ] Upload media piccolo (< 10 MB) funziona
- [ ] Notifica bell realtime arriva in < 2s
- [ ] Dashboard charts renderizzano
- [ ] RLS: client NON vede workspace altrui (verifica con account test)

## Rollback

- Vercel: `vercel rollback` o Dashboard → Promote previous deployment
- DB: migrations DOWN non scritte. In caso rollback schema, ricostruire manualmente dallo stato precedente.

## Collegati
- [[Operations/Development]]
