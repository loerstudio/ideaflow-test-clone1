// src/test/posts/PlatformTabs.test.tsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import PlatformTabs from '@/components/posts/PlatformTabs'

describe('PlatformTabs', () => {
  it('mostra tutti e 5 i bottoni piattaforma', () => {
    render(<PlatformTabs selected={[]} onToggle={() => {}} />)
    expect(screen.getByText('Instagram')).toBeDefined()
    expect(screen.getByText('LinkedIn')).toBeDefined()
    expect(screen.getByText('Facebook')).toBeDefined()
    expect(screen.getByText('TikTok')).toBeDefined()
    expect(screen.getByText('X')).toBeDefined()
  })

  it('chiama onToggle con la piattaforma cliccata', () => {
    const onToggle = vi.fn()
    render(<PlatformTabs selected={[]} onToggle={onToggle} />)
    fireEvent.click(screen.getByText('Instagram'))
    expect(onToggle).toHaveBeenCalledWith('instagram')
  })

  it('marca la piattaforma selezionata con aria-pressed=true', () => {
    render(<PlatformTabs selected={['instagram']} onToggle={() => {}} />)
    const btn = screen.getByText('Instagram').closest('button')
    expect(btn?.getAttribute('aria-pressed')).toBe('true')
  })

  it('piattaforme non selezionate hanno aria-pressed=false', () => {
    render(<PlatformTabs selected={['instagram']} onToggle={() => {}} />)
    const btn = screen.getByText('LinkedIn').closest('button')
    expect(btn?.getAttribute('aria-pressed')).toBe('false')
  })
})
