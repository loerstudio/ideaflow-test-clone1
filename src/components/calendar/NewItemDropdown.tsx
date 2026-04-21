// src/components/calendar/NewItemDropdown.tsx
'use client'

import { useEffect, useId, useRef, useState } from 'react'
import Link from 'next/link'
import { Plus, FileText, Calendar, Lightbulb } from 'lucide-react'
import DropdownPortal from '@/components/ui/DropdownPortal'

const ITEMS = [
  { href: '/posts/new', label: 'Nuovo post', Icon: FileText },
  { href: '/appointments', label: 'Nuovo appuntamento', Icon: Calendar },
  { href: '/ideas', label: 'Nuova idea', Icon: Lightbulb },
] as const

export default function NewItemDropdown() {
  const [open, setOpen] = useState(false)
  const menuId = useId()
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const itemRefs = useRef<Array<HTMLAnchorElement | null>>([])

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

  function handleItemKeyDown(
    e: React.KeyboardEvent<HTMLAnchorElement>,
    index: number,
  ) {
    const count = ITEMS.length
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

  return (
    <div className="relative">
      <button
        type="button"
        ref={triggerRef}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls={menuId}
        className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-semibold text-white transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--background)]"
        style={{
          background: 'linear-gradient(135deg, #8B47D6, #6D28D9)',
          boxShadow: '0 0 12px rgba(139,71,214,0.3)',
        }}
      >
        <Plus size={12} aria-hidden="true" />
        Nuovo
      </button>

      <DropdownPortal
        triggerRef={triggerRef}
        open={open}
        onClose={() => setOpen(false)}
        align="right"
        width={208}
        menuId={menuId}
        ariaLabel="Crea nuovo"
        className="rounded-[8px] border border-[var(--border)] bg-[var(--surface)] py-1 backdrop-blur-xl"
        style={{
          boxShadow:
            '0 12px 40px rgba(0,0,0,0.65), 0 0 0 1px rgba(168,85,247,0.08)',
        }}
      >
        {ITEMS.map(({ href, label, Icon }, i) => (
          <Link
            key={href}
            role="menuitem"
            href={href}
            ref={(el) => {
              itemRefs.current[i] = el
            }}
            onClick={() => setOpen(false)}
            onKeyDown={(e) => handleItemKeyDown(e, i)}
            className="flex items-center gap-2 px-3 py-2 text-[13px] text-[var(--text-primary)] transition-colors hover:bg-[var(--background)] focus-visible:outline-none focus-visible:bg-[var(--background)]"
          >
            <Icon size={14} className="text-[var(--text-muted)]" aria-hidden="true" />
            {label}
          </Link>
        ))}
      </DropdownPortal>
    </div>
  )
}
