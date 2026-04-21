'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

interface Rect {
  top: number
  left: number
  right: number
  bottom: number
  width: number
}

interface Props {
  /**
   * Ref of the trigger element. The menu positions itself relative to the
   * trigger's viewport rect and re-measures on scroll/resize while open.
   */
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
  /** Optional inline style merged into the menu wrapper. */
  style?: React.CSSProperties
  /** Classes for the menu wrapper (position is handled via inline style). */
  className?: string
  /** aria-label for the menu container. */
  ariaLabel?: string
  /** id wired to the trigger's aria-controls. */
  menuId?: string
}

function getRect(el: HTMLElement): Rect {
  const r = el.getBoundingClientRect()
  return {
    top: r.top,
    left: r.left,
    right: r.right,
    bottom: r.bottom,
    width: r.width,
  }
}

/**
 * Render a floating menu inside `document.body` so it escapes any parent
 * stacking context (backdrop-blur, transform, isolate). Positions itself
 * relative to the trigger's viewport rect.
 *
 * This avoids the bug where dropdowns rendered inside the TopBar / Sidebar
 * `backdrop-blur` stacking context would render behind sibling cards on
 * the main page, even with a high z-index, because the z-index was clipped
 * by the parent context.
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
  const [rect, setRect] = useState<Rect | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    setMounted(true)
  }, [])

  useLayoutEffect(() => {
    if (!open) {
      setRect(null)
      return
    }
    const el = triggerRef.current
    if (!el) return
    setRect(getRect(el))
    function reposition() {
      const cur = triggerRef.current
      if (!cur) return
      setRect(getRect(cur))
    }
    window.addEventListener('scroll', reposition, true)
    window.addEventListener('resize', reposition)
    return () => {
      window.removeEventListener('scroll', reposition, true)
      window.removeEventListener('resize', reposition)
    }
  }, [open, triggerRef])

  if (!mounted || !open || !rect) return null

  const top = rect.bottom + gap
  const left = align === 'right' ? rect.right - width : rect.left
  // Clamp within viewport.
  const viewportW = typeof window !== 'undefined' ? window.innerWidth : 1024
  const clampedLeft = Math.max(8, Math.min(left, viewportW - width - 8))

  return createPortal(
    <>
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 z-[2000]"
      />
      <div
        ref={menuRef}
        id={menuId}
        role="menu"
        aria-label={ariaLabel}
        className={`fixed z-[2010] ${className ?? ''}`}
        style={{
          top,
          left: clampedLeft,
          width,
          ...style,
        }}
      >
        {children}
      </div>
    </>,
    document.body,
  )
}
