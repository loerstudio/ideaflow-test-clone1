'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

interface Coords {
  top: number
  left: number
  /** If true, the menu is flipped above the trigger because there's no space below. */
  flippedAbove: boolean
}

interface Props {
  /** Ref of the trigger element. */
  triggerRef: React.RefObject<HTMLElement | null>
  /** When true, the portal is mounted. */
  open: boolean
  /** Called when the overlay is clicked so the parent can close. */
  onClose: () => void
  /** Horizontal anchor. Default: right (menu aligned to trigger's right edge). */
  align?: 'left' | 'right'
  /** Menu width in pixels. */
  width?: number
  /** Vertical gap between trigger and menu. */
  gap?: number
  children: React.ReactNode
  style?: React.CSSProperties
  className?: string
  ariaLabel?: string
  menuId?: string
}

const MIN_MARGIN = 8

/**
 * Floating menu rendered into document.body via React portal. Escapes any
 * parent stacking context created by backdrop-blur / transform ancestors,
 * so the menu never renders behind sibling cards.
 *
 * Positioning strategy:
 *   1. On open, measure the trigger rect immediately.
 *   2. Re-measure in the next animation frame to catch layout settling
 *      (mobile browsers sometimes report stale rects right after a state
 *      change because flex-wrap / backdrop-blur parents haven't laid out).
 *   3. Keep listening to scroll + resize for re-positioning.
 *   4. If there isn't enough room below the trigger, flip above it.
 */
export default function DropdownPortal({
  triggerRef,
  open,
  onClose,
  align = 'right',
  width = 208,
  gap = 6,
  children,
  style,
  className,
  ariaLabel,
  menuId,
}: Props) {
  const [mounted, setMounted] = useState(false)
  const [coords, setCoords] = useState<Coords | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!open) {
      setCoords(null)
      return
    }

    function measure() {
      const el = triggerRef.current
      if (!el) return
      const r = el.getBoundingClientRect()
      const viewportW = window.innerWidth
      const viewportH = window.innerHeight

      const rawLeft =
        align === 'right' ? r.right - width : r.left
      const left = Math.max(
        MIN_MARGIN,
        Math.min(rawLeft, viewportW - width - MIN_MARGIN),
      )

      const menuH = menuRef.current?.offsetHeight ?? 0
      const spaceBelow = viewportH - r.bottom - gap - MIN_MARGIN
      const spaceAbove = r.top - gap - MIN_MARGIN
      const flippedAbove =
        menuH > 0 && spaceBelow < menuH && spaceAbove > spaceBelow

      const top = flippedAbove
        ? Math.max(MIN_MARGIN, r.top - gap - menuH)
        : r.bottom + gap

      setCoords({ top, left, flippedAbove })
    }

    // First measurement: synchronous. Second: after one frame so any
    // post-state-change layout thrash has settled (flex-wrap, font-swap,
    // mobile URL-bar hide/show).
    measure()
    const raf = requestAnimationFrame(measure)

    window.addEventListener('scroll', measure, true)
    window.addEventListener('resize', measure)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', measure, true)
      window.removeEventListener('resize', measure)
    }
  }, [open, align, width, gap, triggerRef])

  if (!mounted || !open || !coords) return null

  return createPortal(
    <>
      <div
        aria-hidden="true"
        onClick={onClose}
        // Overlay sits below the menu but above every stacking context in
        // the app so a tap anywhere outside the menu dismisses it.
        className="fixed inset-0 z-[9998]"
      />
      <div
        ref={menuRef}
        id={menuId}
        role="menu"
        aria-label={ariaLabel}
        className={`fixed z-[9999] ${className ?? ''}`}
        style={{
          top: coords.top,
          left: coords.left,
          width,
          maxHeight: `calc(100vh - ${MIN_MARGIN * 2}px)`,
          overflowY: 'auto',
          ...style,
        }}
      >
        {children}
      </div>
    </>,
    document.body,
  )
}
