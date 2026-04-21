'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

interface Coords {
  top: number
  left: number
  flippedAbove: boolean
}

interface Props {
  triggerRef: React.RefObject<HTMLElement | null>
  open: boolean
  onClose: () => void
  align?: 'left' | 'right'
  width?: number
  gap?: number
  children: React.ReactNode
  style?: React.CSSProperties
  className?: string
  ariaLabel?: string
  menuId?: string
}

const MIN_MARGIN = 8

/**
 * Floating menu rendered into document.body via React portal.
 *
 * Layout strategy — avoids every containing-block trap we've hit so far:
 *   * The portal renders a full-viewport wrapper pinned at `inset: 0` with
 *     `position: fixed` and `pointer-events: none`. This wrapper IS the
 *     guaranteed viewport-sized containing block for the absolutely-
 *     positioned menu inside it, so ancestor `backdrop-filter`, `filter`,
 *     `transform`, and `will-change` can't hijack the menu's position.
 *   * The menu itself uses `position: absolute` relative to that wrapper,
 *     with coordinates from the trigger's `getBoundingClientRect()`
 *     (always viewport-based regardless of scroll containers).
 *   * The overlay receives pointer events and dismisses the menu on click
 *     anywhere outside. The menu re-enables pointer events for itself.
 *
 * Re-measures:
 *   * Synchronously on open (with `menuH = 0`, so the first paint is
 *     below-trigger).
 *   * Once more in the next animation frame so `menuH` is known and the
 *     flip-above decision can kick in if there's no space below.
 *   * On scroll (capture, so we catch scroll containers) and on resize.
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

      const rawLeft = align === 'right' ? r.right - width : r.left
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

  if (!mounted || !open) return null

  // Keep the menu invisible (visibility: hidden) until coords are known,
  // so we never flash it at 0,0 during the first paint.
  const ready = coords !== null

  return createPortal(
    <div
      // Viewport-sized wrapper. position: fixed + inset: 0 turns this into
      // a reliable containing block for the absolute-positioned menu,
      // regardless of any ancestor containing-block traps.
      className="fixed inset-0 z-[9998]"
      style={{ pointerEvents: 'none' }}
      aria-hidden={!open}
    >
      {/* Overlay — captures outside clicks. */}
      <div
        onClick={onClose}
        className="absolute inset-0"
        style={{ pointerEvents: 'auto' }}
        aria-hidden="true"
      />
      <div
        ref={menuRef}
        id={menuId}
        role="menu"
        aria-label={ariaLabel}
        className={`absolute ${className ?? ''}`}
        style={{
          pointerEvents: 'auto',
          top: ready ? coords.top : -9999,
          left: ready ? coords.left : -9999,
          width,
          maxHeight: `calc(100vh - ${MIN_MARGIN * 2}px)`,
          overflowY: 'auto',
          visibility: ready ? 'visible' : 'hidden',
          ...style,
        }}
      >
        {children}
      </div>
    </div>,
    document.body,
  )
}
