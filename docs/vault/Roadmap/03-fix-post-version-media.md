---
type: roadmap
priority: alta
effort: "10min"
status: todo
tags: [roadmap, bug, media]
created: 2026-04-20
---

# Fix: form salva post quando ci sono media

Verificare che `media_ids` vengano realmente salvati in `post_version_media` dopo `createPost`.

## Checklist

- [ ] Crea post con 2 immagini
- [ ] Verifica DB: `select * from post_version_media where post_version_id in (...)` → 2 righe
- [ ] Verifica edit post: thumbnail già presenti pre-popolano la lista

## Riferimenti
- [[Features/Media-pipeline]]
- Action `createPost`
