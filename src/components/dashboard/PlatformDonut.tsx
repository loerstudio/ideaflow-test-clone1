// src/components/dashboard/PlatformDonut.tsx
//
// Donut chart SVG per distribuzione post per piattaforma.

import type { Platform } from '@/lib/types'

interface Slice {
  platform: Platform
  count: number
  color: string
}

interface Props {
  slices: Slice[]
  /** Numero totale per centro. */
  total: number
}

const PLATFORM_LABEL: Record<Platform, string> = {
  instagram: 'Instagram',
  linkedin: 'LinkedIn',
  facebook: 'Facebook',
  tiktok: 'TikTok',
  x: 'X',
}

export default function PlatformDonut({ slices, total }: Props) {
  const cx = 50
  const cy = 50
  const r = 34
  const strokeWidth = 14
  const circumference = 2 * Math.PI * r

  const ordered = slices.filter((s) => s.count > 0)
  const sum = ordered.reduce((a, s) => a + s.count, 0) || 1

  let accumulated = 0

  return (
    <div className="flex items-center gap-5">
      <svg viewBox="0 0 100 100" className="h-[120px] w-[120px] shrink-0" role="img" aria-label="Distribuzione piattaforme">
        {/* Traccia di sfondo */}
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="transparent"
          stroke="var(--surface-2)"
          strokeWidth={strokeWidth}
        />

        {ordered.map((s, i) => {
          const ratio = s.count / sum
          const dash = ratio * circumference
          const gap = circumference - dash
          // Offset: parte da 12 (alto) e gira in senso orario
          const offset = -accumulated * circumference - circumference * 0.25
          accumulated += ratio
          return (
            <circle
              key={s.platform + i}
              cx={cx}
              cy={cy}
              r={r}
              fill="transparent"
              stroke={s.color}
              strokeWidth={strokeWidth}
              strokeDasharray={`${dash} ${gap}`}
              strokeDashoffset={offset}
              transform={`rotate(0 ${cx} ${cy})`}
              style={{ transition: 'stroke-dasharray 400ms ease' }}
            />
          )
        })}

        {/* Centro: totale */}
        <text
          x={cx}
          y={cy - 1}
          textAnchor="middle"
          dominantBaseline="middle"
          fill="var(--text-primary)"
          fontSize="14"
          fontWeight="700"
          fontFamily="var(--font-display), sans-serif"
          letterSpacing="-0.03em"
        >
          {total}
        </text>
        <text
          x={cx}
          y={cy + 9}
          textAnchor="middle"
          dominantBaseline="middle"
          fill="var(--text-muted)"
          fontSize="5"
          letterSpacing="0.1em"
          style={{ textTransform: 'uppercase' }}
        >
          post
        </text>
      </svg>

      {/* Legend */}
      <ul className="flex flex-col gap-1.5 text-xs">
        {ordered.length === 0 ? (
          <li className="text-[var(--text-muted)]">Nessun dato</li>
        ) : (
          ordered.map((s) => (
            <li key={s.platform} className="flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
                style={{ background: s.color, boxShadow: `0 0 8px ${s.color}66` }}
              />
              <span className="text-[var(--text-primary)]">{PLATFORM_LABEL[s.platform]}</span>
              <span className="text-[var(--text-muted)]">· {s.count}</span>
            </li>
          ))
        )}
      </ul>
    </div>
  )
}
