// src/components/dashboard/ActivityChart.tsx
//
// Bar chart SVG per post programmati ultimi N giorni. Pattern dots di sfondo.
// Server component: riceve dati già aggregati.

interface Props {
  /** Array (length=days) di count post per giorno, in ordine cronologico (oldest first). */
  data: Array<{ date: string; count: number; isToday?: boolean }>
  /** Height svg. Default 140. */
  height?: number
}

export default function ActivityChart({ data, height = 140 }: Props) {
  const max = Math.max(1, ...data.map((d) => d.count))
  const barWidth = 100 / data.length
  const padding = 0.25 // 25% space between bars

  return (
    <div className="relative">
      {/* Pattern di sfondo */}
      <div
        className="pattern-dots absolute inset-0 rounded-[12px]"
        aria-hidden
        style={{ maskImage: 'linear-gradient(180deg, black 0%, transparent 100%)' }}
      />

      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="relative h-[140px] w-full"
        style={{ height }}
        role="img"
        aria-label="Attività settimanale"
      >
        <defs>
          <linearGradient id="barGrad" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#C084FC" stopOpacity="1" />
            <stop offset="100%" stopColor="#6D28D9" stopOpacity="0.8" />
          </linearGradient>
          <linearGradient id="barGradToday" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#F0ABFC" stopOpacity="1" />
            <stop offset="100%" stopColor="#A855F7" stopOpacity="1" />
          </linearGradient>
        </defs>

        {/* Linee orizzontali subtle guide */}
        {[25, 50, 75].map((y) => (
          <line
            key={y}
            x1="0"
            x2="100"
            y1={y}
            y2={y}
            stroke="rgba(168,85,247,0.06)"
            strokeWidth="0.3"
            strokeDasharray="1 1"
          />
        ))}

        {data.map((d, i) => {
          const barH = (d.count / max) * 80 // max 80% height
          const x = i * barWidth + (barWidth * padding) / 2
          const w = barWidth * (1 - padding)
          const y = 95 - barH
          return (
            <g key={d.date}>
              <rect
                x={x}
                y={y}
                width={w}
                height={barH}
                rx={0.8}
                fill={d.isToday ? 'url(#barGradToday)' : 'url(#barGrad)'}
                opacity={d.count === 0 ? 0.15 : 1}
              />
              {d.isToday && (
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height="0.6"
                  fill="#F0ABFC"
                  opacity="0.9"
                />
              )}
            </g>
          )
        })}
      </svg>

      {/* Labels asse X */}
      <div className="mt-2 flex justify-between text-[10px] text-[var(--text-muted)]">
        {data.map((d) => (
          <span key={d.date} className={d.isToday ? 'text-[var(--accent)] font-semibold' : ''}>
            {d.date}
          </span>
        ))}
      </div>
    </div>
  )
}
