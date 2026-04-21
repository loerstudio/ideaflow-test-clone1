// src/components/calendar/CalendarFilter.tsx
'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import DropdownPortal from '@/components/ui/DropdownPortal'
import type { CalendarEntityType } from '@/lib/types'

const STORAGE_KEY = 'ideaflow:calendar:filter:v1'
const ALL: CalendarEntityType[] = ['post', 'appointment', 'idea']

const LABEL: Record<CalendarEntityType, string> = {
  post: 'Post',
  appointment: 'Appuntamenti',
  idea: 'Idee',
}

export function readFilterFromStorage(): CalendarEntityType[] {
  if (typeof window === 'undefined') return [...ALL]
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return [...ALL]
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return [...ALL]
    const valid = parsed.filter(
      (x): x is CalendarEntityType =>
        x === 'post' || x === 'appointment' || x === 'idea',
    )
    return valid.length > 0 ? valid : [...ALL]
  } catch {
    return [...ALL]
  }
}

export function writeFilterToStorage(value: CalendarEntityType[]): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
}

interface Props {
  value: CalendarEntityType[]
  onChange: (next: CalendarEntityType[]) => void
}

export default function CalendarFilter({ value, onChange }: Props) {
  const [open, setOpen] = useState(false)
  const menuId = useId()
  const descId = useId()
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([])

  // When the menu opens, move focus to the first item. The menu is rendered
  // via a portal whose children mount on a second render, so we poll with
  // rAF until the ref is populated before focusing.
  useEffect(() => {
    if (!open) return
    let raf = 0
    let attempts = 0
    const tryFocus = () => {
      const first = itemRefs.current[0]
      if (first) {
        first.focus()
        return
      }
      if (attempts++ < 5) raf = requestAnimationFrame(tryFocus)
    }
    raf = requestAnimationFrame(tryFocus)
    return () => cancelAnimationFrame(raf)
  }, [open])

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

  const label =
    value.length === ALL.length
      ? 'Tutti i tipi'
      : value.length === 0
        ? 'Nessun filtro'
        : value.map((t) => LABEL[t]).join(' + ')

  function toggle(t: CalendarEntityType) {
    if (value.includes(t)) {
      if (value.length === 1) return // cannot unselect last
      onChange(value.filter((x) => x !== t))
    } else {
      onChange([...value, t])
    }
  }

  function handleItemKeyDown(e: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    const count = ALL.length
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      itemRefs.current[(index + 1) % count]?.focus()
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      itemRefs.current[(index - 1 + count) % count]?.focus()
    } else if (e.key === 'Home') {
      e.preventDefault()
      itemRefs.current[0]?.focus()
    } else if (e.key === 'End') {
      e.preventDefault()
      itemRefs.current[count - 1]?.focus()
    }
  }

  const lastRemainingOnlyType = value.length === 1 ? value[0] : null

  return (
    <div className="relative">
      <span id={descId} className="sr-only">
        Almeno un tipo di evento deve rimanere selezionato.
      </span>
      <button
        type="button"
        ref={triggerRef}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls={menuId}
        className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--border)] bg-transparent px-3 py-1.5 text-[12px] text-[var(--text-primary)] hover:border-[var(--border-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
      >
        {label}
        <ChevronDown
          size={12}
          className={`text-[var(--text-muted)] transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      <DropdownPortal
        triggerRef={triggerRef}
        open={open}
        onClose={() => setOpen(false)}
        align="right"
        width={208}
        menuId={menuId}
        ariaLabel="Filtro tipi di evento"
        className="rounded-[8px] border border-[var(--border)] bg-[var(--surface)] py-1 backdrop-blur-xl"
        style={{
          boxShadow:
            '0 12px 40px rgba(0,0,0,0.65), 0 0 0 1px rgba(168,85,247,0.08)',
        }}
      >
        {ALL.map((t, i) => {
              const checked = value.includes(t)
              const isLast = checked && lastRemainingOnlyType === t
              return (
                <button
                  key={t}
                  type="button"
                  ref={(el) => {
                    itemRefs.current[i] = el
                  }}
                  role="menuitemcheckbox"
                  aria-checked={checked}
                  aria-disabled={isLast || undefined}
                  aria-describedby={isLast ? descId : undefined}
                  onClick={() => !isLast && toggle(t)}
                  onKeyDown={(e) => handleItemKeyDown(e, i)}
                  title={isLast ? 'Almeno un tipo deve essere selezionato' : undefined}
                  className={`flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] transition-colors focus-visible:outline-none focus-visible:bg-[var(--surface)] ${
                    isLast
                      ? 'cursor-not-allowed opacity-50'
                      : 'cursor-pointer hover:bg-[var(--background)]'
                  } text-[var(--text-primary)]`}
                >
                  <span
                    className={`flex h-4 w-4 items-center justify-center rounded border ${
                      checked
                        ? 'border-[var(--accent)] bg-[var(--accent)]'
                        : 'border-[var(--border)]'
                    }`}
                    aria-hidden="true"
                  >
                    {checked && (
                      <svg viewBox="0 0 12 12" className="h-3 w-3 text-white">
                        <path
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          d="M2 6l2.5 2.5L10 3"
                        />
                      </svg>
                    )}
                  </span>
                  {LABEL[t]}
                </button>
              )
            })}
      </DropdownPortal>
    </div>
  )
}
