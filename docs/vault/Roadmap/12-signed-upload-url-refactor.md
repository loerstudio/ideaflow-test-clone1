---
type: roadmap
priority: bassa
effort: "1.5h"
status: todo
tags: [roadmap, media, production]
created: 2026-04-20
---

# Refactor signed upload URL (production-ready)

**Dipendenze**: deploy Vercel imminente.

Necessario perché Vercel limita body request a 100MB.

## Checklist

- [ ] Action `requestUploadUrl(workspaceId, mimeType)` → genera signed URL Supabase
- [ ] Client: upload diretto a Storage (bypassa Vercel)
- [ ] Action `notifyUploadComplete(mediaId)` → trigger pipeline async
- [ ] Worker: usa `media_processing_jobs` queue + cron poll OR Supabase webhook

## Collegati
- [[Roadmap]]
- [[Features/Media-pipeline]]
- [[Operations/Deploy]]
