'use client'

import { useEffect, useId, useRef, useState } from 'react'
import Link from 'next/link'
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
  const menuId = useId()
  const triggerRef = useRef<HTMLButtonElement | null>(null)

  async function handleSwitch(id: string) {
    setOpen(false)
    setLoading(true)
    await switchWorkspace(id)
    setLoading(false)
  }

  // Esc chiude, restituisce focus al trigger
  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        onClick={() => setOpen((v) => !v)}
        disabled={loading}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls={menuId}
        className="flex cursor-pointer items-center gap-2 rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 text-sm text-[var(--text-primary)] transition-colors hover:border-[var(--border-hover)] disabled:opacity-50"
      >
        <span className="max-w-[160px] truncate">
          {activeWorkspace?.name ?? 'Nessun workspace'}
        </span>
        <ChevronDown
          size={14}
          className={`shrink-0 text-[var(--text-muted)] transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <>
          {/* Backdrop: cattura click fuori. z-40 sotto al menu z-50, sopra al resto. */}
          <div
            className="fixed inset-0 z-40"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          {/* Menu: z-50 per stare sopra TopBar backdrop-blur stacking context. */}
          <div
            id={menuId}
            role="menu"
            aria-label="Seleziona workspace"
            className="absolute left-0 top-[calc(100%+6px)] z-50 w-56 overflow-hidden rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] py-1 backdrop-blur-xl animate-mount"
            style={{ boxShadow: '0 12px 40px rgba(0,0,0,0.65), 0 0 0 1px rgba(168,85,247,0.08)' }}
          >
            {workspaces.length === 0 && (
              <p className="px-3 py-2 text-xs text-[var(--text-muted)]">
                Nessun workspace. Creane uno.
              </p>
            )}
            {workspaces.map((ws) => {
              const isActive = ws.id === activeWorkspace?.id
              return (
                <button
                  key={ws.id}
                  role="menuitemradio"
                  aria-checked={isActive}
                  onClick={() => handleSwitch(ws.id)}
                  className={`flex w-full cursor-pointer items-center px-3 py-2 text-left text-sm transition-colors hover:bg-[var(--surface)] focus:bg-[var(--surface)] focus:outline-none ${
                    isActive
                      ? 'font-medium text-[var(--accent-light)]'
                      : 'text-[var(--text-primary)]'
                  }`}
                >
                  {ws.name}
                </button>
              )
            })}
            <div className="mt-1 border-t border-[var(--border)]">
              <Link
                href="/clients"
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex cursor-pointer items-center gap-2 px-3 py-2 text-sm text-[var(--text-muted)] transition-colors hover:bg-[var(--surface)] hover:text-[var(--text-primary)] focus:bg-[var(--surface)] focus:text-[var(--text-primary)] focus:outline-none"
              >
                <Plus size={14} aria-hidden="true" />
                Nuovo workspace
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
