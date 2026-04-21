// src/test/calendar/MobileDrawer.test.tsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import MobileDrawer from '@/components/calendar/MobileDrawer'

describe('MobileDrawer', () => {
  it('does not render content when closed', () => {
    render(
      <MobileDrawer open={false} onClose={() => {}} labelledBy="t1">
        <p>content</p>
      </MobileDrawer>,
    )
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('renders as dialog with aria-modal and aria-labelledby when open', () => {
    render(
      <MobileDrawer open={true} onClose={() => {}} labelledBy="t1">
        <h2 id="t1">Mercoledì 15 Aprile</h2>
        content
      </MobileDrawer>,
    )
    const dialog = screen.getByRole('dialog')
    expect(dialog.getAttribute('aria-modal')).toBe('true')
    expect(dialog.getAttribute('aria-labelledby')).toBe('t1')
  })

  it('calls onClose on overlay click', () => {
    const onClose = vi.fn()
    render(
      <MobileDrawer open={true} onClose={onClose} labelledBy="t1">
        <h2 id="t1">Titolo</h2>
      </MobileDrawer>,
    )
    fireEvent.click(screen.getByTestId('drawer-overlay'))
    expect(onClose).toHaveBeenCalled()
  })

  it('calls onClose on Esc key', () => {
    const onClose = vi.fn()
    render(
      <MobileDrawer open={true} onClose={onClose} labelledBy="t1">
        <h2 id="t1">Titolo</h2>
      </MobileDrawer>,
    )
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalled()
  })

  it('renders a visible close button and focuses it when opened', () => {
    render(
      <MobileDrawer open={true} onClose={() => {}} labelledBy="t1">
        <h2 id="t1">Titolo</h2>
      </MobileDrawer>,
    )
    const closeBtn = screen.getByRole('button', { name: /chiudi/i })
    expect(document.activeElement).toBe(closeBtn)
  })

  it('Tab from the last focusable element wraps back to the close button (focus trap)', () => {
    render(
      <MobileDrawer open={true} onClose={() => {}} labelledBy="t1">
        <h2 id="t1">Titolo</h2>
        <a href="#link-one">Uno</a>
        <a href="#link-two">Due</a>
      </MobileDrawer>,
    )
    const closeBtn = screen.getByRole('button', { name: /chiudi/i })
    const linkTwo = screen.getByRole('link', { name: /due/i })
    act(() => {
      linkTwo.focus()
    })
    fireEvent.keyDown(linkTwo, { key: 'Tab' })
    expect(document.activeElement).toBe(closeBtn)
  })

  it('Shift+Tab from the close button wraps to the last focusable element', () => {
    render(
      <MobileDrawer open={true} onClose={() => {}} labelledBy="t1">
        <h2 id="t1">Titolo</h2>
        <a href="#link-one">Uno</a>
        <a href="#link-two">Due</a>
      </MobileDrawer>,
    )
    const closeBtn = screen.getByRole('button', { name: /chiudi/i })
    const linkTwo = screen.getByRole('link', { name: /due/i })
    act(() => {
      closeBtn.focus()
    })
    fireEvent.keyDown(closeBtn, { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(linkTwo)
  })

  it('returns focus to the previously focused element when closed', () => {
    // Arrange: something focused outside the drawer
    const outside = document.createElement('button')
    outside.textContent = 'outside'
    document.body.appendChild(outside)
    outside.focus()
    expect(document.activeElement).toBe(outside)

    const { rerender } = render(
      <MobileDrawer open={false} onClose={() => {}} labelledBy="t1">
        <h2 id="t1">Titolo</h2>
      </MobileDrawer>,
    )
    // Act: open then close
    rerender(
      <MobileDrawer open={true} onClose={() => {}} labelledBy="t1">
        <h2 id="t1">Titolo</h2>
      </MobileDrawer>,
    )
    rerender(
      <MobileDrawer open={false} onClose={() => {}} labelledBy="t1">
        <h2 id="t1">Titolo</h2>
      </MobileDrawer>,
    )

    // Assert: focus returned to the originally focused element
    expect(document.activeElement).toBe(outside)
    document.body.removeChild(outside)
  })
})
