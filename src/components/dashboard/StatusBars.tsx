// src/components/dashboard/StatusBars.tsx
//
// Horizontal bars per breakdown status post. Versione compatta.

import type { PostStatus } from '@/lib/types'

interface Row {
  status: PostStatus
  count: number
  label: string
  color: string
}

interface Props {
  rows: Row[]
}

export default function StatusBars({ rows }: Props) {
  const max = Math.max(1, ...rows.map((r) => r.count))

  return (
    <ul className="flex flex-col gap-2.5">
      {rows.map((r) => {
        const pct = (r.count / max) * 100
        return (
          <li key={r.status} className="flex flex-col gap-1">
            <div className="flex items-baseline justify-between text-xs">
              <span className="text-[var(--text-muted)]">{r.label}</span>
              <span className="font-mono font-semibold text-[var(--text-primary)]">{r.count}</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-[9999px] bg-[var(--surface-2)]">
              <div
                className="h-full rounded-[9999px] transition-all duration-500"
                style={{
                  width: `${pct}%`,
                  background: r.color,
                  boxShadow: r.count > 0 ? `0 0 8px ${r.color}77` : 'none',
                }}
              />
            </div>
          </li>
        )
      })}
    </ul>
  )
}
