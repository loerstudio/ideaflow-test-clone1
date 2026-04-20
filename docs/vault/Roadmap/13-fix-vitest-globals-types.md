---
type: roadmap
priority: bassa
effort: "5min"
status: todo
tags: [roadmap, testing, cosmetic]
created: 2026-04-20
---

# Fix test TypeScript globals

In `tsconfig.json` aggiungere:

```json
"compilerOptions": {
  "types": ["vitest/globals"]
}
```

Eliminerà i 67 errori "Cannot find name 'describe'".

## Collegati
- [[Roadmap]]
- [[Operations/Testing]]
