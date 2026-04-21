// src/test/calendar/CalendarFilter.test.tsx
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react'
import CalendarFilter, {
  readFilterFromStorage,
} from '@/components/calendar/CalendarFilter'

beforeEach(() => {
  window.localStorage.removeItem('ideaflow:calendar:filter:v1')
})

describe('readFilterFromStorage', () => {
  it('returns all three types when storage is empty', () => {
    expect(readFilterFromStorage().sort()).toEqual(['appointment', 'idea', 'post'])
  })

  it('parses stored JSON array', () => {
    localStorage.setItem('ideaflow:calendar:filter:v1', JSON.stringify(['post']))
    expect(readFilterFromStorage()).toEqual(['post'])
  })

  it('falls back to defaults on malformed JSON', () => {
    localStorage.setItem('ideaflow:calendar:filter:v1', 'not json')
    expect(readFilterFromStorage().sort()).toEqual(['appointment', 'idea', 'post'])
  })
})

describe('CalendarFilter', () => {
  it('renders trigger labeled "Tutti i tipi" when all selected', () => {
    render(<CalendarFilter value={['post', 'appointment', 'idea']} onChange={() => {}} />)
    expect(screen.getByRole('button', { name: /tutti i tipi/i })).toBeDefined()
  })

  it('opens menu with 3 checkboxes on click', () => {
    render(<CalendarFilter value={['post', 'appointment', 'idea']} onChange={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: /tutti i tipi/i }))
    expect(screen.getAllByRole('menuitemcheckbox').length).toBe(3)
  })

  it('disables the last-remaining checkbox with aria-disabled', () => {
    render(<CalendarFilter value={['post']} onChange={() => {}} />)
    fireEvent.click(screen.getByRole('button'))
    const postItem = screen.getByRole('menuitemcheckbox', { name: /post/i })
    expect(postItem.getAttribute('aria-disabled')).toBe('true')
  })

  it('exposes the disabled-state explanation via aria-describedby (not just title)', () => {
    render(<CalendarFilter value={['post']} onChange={() => {}} />)
    fireEvent.click(screen.getByRole('button'))
    const postItem = screen.getByRole('menuitemcheckbox', { name: /post/i })
    const describedById = postItem.getAttribute('aria-describedby')
    expect(describedById).toBeTruthy()
    const descriptor = document.getElementById(describedById as string)
    expect(descriptor?.textContent).toMatch(/almeno un tipo/i)
  })

  it('invokes onChange when toggling an available type', () => {
    const onChange = vi.fn()
    render(
      <CalendarFilter value={['post', 'appointment', 'idea']} onChange={onChange} />,
    )
    fireEvent.click(screen.getByRole('button'))
    fireEvent.click(screen.getByRole('menuitemcheckbox', { name: /idee/i }))
    expect(onChange).toHaveBeenCalledWith(expect.arrayContaining(['post', 'appointment']))
    expect(onChange).toHaveBeenCalledWith(expect.not.arrayContaining(['idea']))
  })

  it('moves focus to the first menu item when opened', async () => {
    render(<CalendarFilter value={['post', 'appointment', 'idea']} onChange={() => {}} />)
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: /tutti i tipi/i }))
    })
    await waitFor(() => {
      const first = screen.getAllByRole('menuitemcheckbox')[0]
      expect(document.activeElement).toBe(first)
    })
  })

  it('ArrowDown moves focus to next menu item, ArrowUp to previous, wraps', async () => {
    render(<CalendarFilter value={['post', 'appointment', 'idea']} onChange={() => {}} />)
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: /tutti i tipi/i }))
    })
    await waitFor(() => {
      const items = screen.getAllByRole('menuitemcheckbox')
      expect(document.activeElement).toBe(items[0])
    })
    const items = screen.getAllByRole('menuitemcheckbox')
    fireEvent.keyDown(items[0], { key: 'ArrowDown' })
    expect(document.activeElement).toBe(items[1])
    fireEvent.keyDown(items[1], { key: 'ArrowDown' })
    expect(document.activeElement).toBe(items[2])
    fireEvent.keyDown(items[2], { key: 'ArrowDown' })
    expect(document.activeElement).toBe(items[0]) // wraps
    fireEvent.keyDown(items[0], { key: 'ArrowUp' })
    expect(document.activeElement).toBe(items[2]) // wraps backwards
  })

  it('Home/End jump to first/last menu items', async () => {
    render(<CalendarFilter value={['post', 'appointment', 'idea']} onChange={() => {}} />)
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: /tutti i tipi/i }))
    })
    const items = await screen.findAllByRole('menuitemcheckbox')
    fireEvent.keyDown(items[0], { key: 'End' })
    expect(document.activeElement).toBe(items[2])
    fireEvent.keyDown(items[2], { key: 'Home' })
    expect(document.activeElement).toBe(items[0])
  })
})
