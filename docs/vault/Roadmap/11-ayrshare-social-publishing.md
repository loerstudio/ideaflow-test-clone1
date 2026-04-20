---
type: roadmap
priority: bassa
effort: "4h"
status: todo
tags: [roadmap, integration, social]
created: 2026-04-20
---

# Pubblicazione social via Ayrshare

**Dipendenze**: account Ayrshare, MCP server `vanman2024/ayrshare-mcp` installato.

Originalmente nei prompt iniziali (Agente 4). Skippato perché MCP non installato.

## Checklist

- [ ] Setup account Ayrshare + API key in `.env.local`
- [ ] Action `publishPost(postId)` chiama API per ogni post_version
- [ ] Status update: scheduled → published o failed
- [ ] Cron per auto-pubblicazione quando `scheduled_at <= now()`

## Collegati
- [[Roadmap]]
- [[Architecture/Workflow-states]]
