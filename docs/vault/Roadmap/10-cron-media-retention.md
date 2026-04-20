---
type: roadmap
priority: bassa
effort: "30min"
status: todo
tags: [roadmap, cron, media]
created: 2026-04-20
---

# Cron retention cleanup media

## Checklist

- [ ] Route `/api/cron/media-retention` GET
- [ ] Logica: `update media_assets set deleted_at = now() where retention_until < now() and deleted_at is null`
- [ ] Storage cleanup: per ogni media con `deleted_at` > 30gg, rimuovi da bucket
- [ ] Configurare in `vercel.ts` cron daily 3am
- [ ] Test: `curl localhost:3000/api/cron/media-retention`

## Collegati
- [[Roadmap]]
- [[Features/Media-pipeline]]
- [[Decisions/2026-04-20-soft-delete-media]]
