---
type: decision
tags: [decision, media, schema]
date: 2026-04-20
status: accepted
---

# Media: per post intero, non per piattaforma

## Contesto
Ogni post ha 1-5 piattaforme target (Instagram, LinkedIn, FB, TikTok, X). I media (foto/video) possono essere allegati a:
- **A) `posts`** — un set unico usato su tutte le piattaforme
- **B) `post_versions`** — ogni piattaforma ha i suoi media (Reel 9:16 per IG, immagine 1:1 per LinkedIn, ecc.)

## Decisione
**B tecnico, A in pratica**: schema ha `post_version_media` (joined con post_versions, quindi per-piattaforma tecnicamente), **ma l'app attualmente inserisce lo stesso set di media in tutte le versioni** (media a livello post in UX).

## Motivazioni
- UX: gli utenti caricano UNA volta per post
- Schema lascia aperta la futura differenziazione per piattaforma (feature avanzata)
- Hootsuite/Buffer/Later fanno così

## Conseguenze
- `createPost` / `updatePost` prendono `media_ids[]` a livello post
- Helper `attachMediaToVersions` replica lo stesso set su ogni `post_version`
- Futuro: UI per override per piattaforma senza cambiare schema

## Collegati
- [[Migrations/004-media-publishing]]
- [[Features/Media-pipeline]]
