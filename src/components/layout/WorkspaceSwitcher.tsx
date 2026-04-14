// src/components/layout/WorkspaceSwitcher.tsx
'use client'

import { useState } from 'react'
import { ChevronDown, Plus } from 'lucide-react'
import { switchWorkspace } from '@/lib/workspace/actions'
import type { Workspace } from '@/lib/types'

interface Props {
  workspaces: Workspace[]
  activeWorkspace: Workspace | null
}

export default function WorkspaceSwitcher({ workspaces, activeWorkspace }: Props) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSwitch(id: string) {
    setOpen(false)
    setLoading(true)
    await switchWorkspace(id)
    setLoading(false)
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        disabled={loading}
        className="flex items-center gap-2 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm text-[var(--text-primary)] hover:bg-[var(--background)] disabled:opacity-50"
      >
        <span className="max-w-[160px] truncate">
          {activeWorkspace?.name ?? 'Nessun workspace'}
        </span>
        <ChevronDown size={14} className="shrink-0" />
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div className="absolute left-0 top-full z-20 mt-1 w-56 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] shadow-sm">
            {workspaces.length === 0 && (
              <p className="px-3 py-2 text-xs text-[var(--text-muted)]">
                Nessun workspace. Creane uno.
              </p>
            )}
            {workspaces.map((ws) => (
              <button
                key={ws.id}
                onClick={() => handleSwitch(ws.id)}
                className={`flex w-full items-center px-3 py-2 text-left text-sm transition-colors hover:bg-[var(--background)] ${
                  ws.id === activeWorkspace?.id
                    ? 'font-medium text-[var(--accent)]'
                    : 'text-[var(--text-primary)]'
                }`}
              >
                {ws.name}
              </button>
            ))}
            <div className="border-t border-[var(--border)]">
              <a
                href="/clients"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 px-3 py-2 text-sm text-[var(--text-muted)] transition-colors hover:bg-[var(--background)]"
              >
                <Plus size={14} />
                Nuovo workspace
              </a>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
