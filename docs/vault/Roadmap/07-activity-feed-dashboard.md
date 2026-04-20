---
type: roadmap
priority: media
effort: "1h"
status: todo
tags: [roadmap, dashboard]
created: 2026-04-20
---

# Activity feed dashboard

Sezione "Attività recente" con timeline ultimi 10 eventi:

- post creati
- post approvati/rifiutati
- nuove idee
- messaggi

**Query**: union su 4 tabelle ordinate per `created_at desc limit 10`.

## Collegati
- [[Roadmap]]
- [[Architecture/Data-model]]
