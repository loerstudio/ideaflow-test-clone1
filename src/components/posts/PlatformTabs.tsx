// src/components/posts/PlatformTabs.tsx
'use client'

import type { Platform } from '@/lib/types'

const PLATFORMS: { id: Platform; label: string }[] = [
  { id: 'instagram', label: 'Instagram' },
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'facebook', label: 'Facebook' },
  { id: 'tiktok', label: 'TikTok' },
  { id: 'x', label: 'X' },
]

interface Props {
  selected: Platform[]
  onToggle: (platform: Platform) => void
}

export default function PlatformTabs({ selected, onToggle }: Props) {
  return (
    <div className="flex flex-wrap gap-2">
      {PLATFORMS.map(({ id, label }) => {
        const isSelected = selected.includes(id)
        return (
          <button
            key={id}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onToggle(id)}
            className={`rounded-[9999px] border px-3 py-1 text-sm font-medium transition-colors ${
              isSelected
                ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:border-[var(--accent)] hover:text-[var(--accent)]'
            }`}
          >
            {label}
          </button>
        )
      })}
    </div>
  )
}
