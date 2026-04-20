---
type: roadmap
priority: media
effort: "2h"
status: todo
tags: [roadmap, calendar, ux]
created: 2026-04-20
---

# Calendar drag&drop per spostare post

**Dipendenze**: `npm install @dnd-kit/core @dnd-kit/sortable`

## Checklist

- [ ] Wrap CalendarView in DndContext
- [ ] Post cards `useDraggable`
- [ ] Day cells `useDroppable`
- [ ] On drop → `updatePostScheduledAt(postId, newDate)` server action
- [ ] Toast conferma + revalidate

## Collegati
- [[Roadmap]]
