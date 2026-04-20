---
type: roadmap
priority: alta
effort: "5min"
status: todo
tags: [roadmap, media, testing]
created: 2026-04-20
---

# Verifica upload media end-to-end (free tier strategy)

**Dipendenze**: nessuna (free tier permanente confermato)

## Checklist

- [ ] Test upload immagine < 5MB su `/posts/new`
- [ ] Test upload immagine 25MB (compress trigger)
- [ ] Test upload video 30MB (compress 1 pass 1080p)
- [ ] Test upload video 80-150MB (compress retry 720p o 480p)
- [ ] Test upload video > 200MB → deve bloccare client-side
- [ ] Verifica thumbnail rendering nel post editor + post detail

## Riferimenti
- [[Decisions/2026-04-20-free-tier-storage-strategy]]
- [[Features/Media-pipeline]]
