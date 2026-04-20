---
tags: [roadmap, todo, index]
aliases: [Roadmap, TODO]
---

# 🗺️ Roadmap

Ogni item è una nota atomica in [[Roadmap/]]. Aggiornare `status` nel frontmatter (`todo` → `doing` → `done`). Questa pagina è solo indice — Dataview la aggiorna live.

> **Legend priority**: 🔴 alta · 🟡 media · 🟢 bassa
> **Legend status**: ⏳ todo · 🔄 doing · ✅ done

---

## 🔴 Alta priorità

```dataview
table without id
  ("🔗 " + file.link) as Item,
  effort as Effort,
  status as Status
from "Roadmap"
where priority = "alta" and status != "done"
sort file.name asc
```

## 🟡 Media priorità

```dataview
table without id
  ("🔗 " + file.link) as Item,
  effort as Effort,
  status as Status
from "Roadmap"
where priority = "media" and status != "done"
sort file.name asc
```

## 🟢 Bassa priorità

```dataview
table without id
  ("🔗 " + file.link) as Item,
  effort as Effort,
  status as Status
from "Roadmap"
where priority = "bassa" and status != "done"
sort file.name asc
```

## ✅ Done

```dataview
table without id
  ("🔗 " + file.link) as Item,
  priority as Priority,
  effort as Effort
from "Roadmap"
where status = "done"
sort file.mtime desc
```

---

## 🚧 Deploy

Vedi [[Roadmap/_Production-deploy]].

## Collegati
- [[_Home]]
- [[_Resume]]
- [[Sessions/2026-04-20-sprint]]
