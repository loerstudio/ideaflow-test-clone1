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
            className="cursor-pointer rounded-[9999px] border px-3 py-1 text-sm font-medium transition-all"
            style={isSelected ? {
              background: 'linear-gradient(135deg, #A855F7, #6D28D9)',
              borderColor: 'transparent',
              color: 'white',
              boxShadow: '0 0 12px rgba(168,85,247,0.3)',
            } : {
              background: 'var(--surface-2)',
              borderColor: 'var(--border)',
              color: 'var(--text-muted)',
            }}
          >
            {label}
          </button>
        )
      })}
    </div>
  )
}
