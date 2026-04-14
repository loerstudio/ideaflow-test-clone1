// src/test/posts/PostStatusBadge.test.tsx
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import PostStatusBadge from '@/components/posts/PostStatusBadge'

describe('PostStatusBadge', () => {
  it('mostra "Bozza" per draft', () => {
    render(<PostStatusBadge status="draft" />)
    expect(screen.getByText('Bozza')).toBeDefined()
  })
  it('mostra "Pronto" per ready', () => {
    render(<PostStatusBadge status="ready" />)
    expect(screen.getByText('Pronto')).toBeDefined()
  })
  it('mostra "Pubblicato" per published', () => {
    render(<PostStatusBadge status="published" />)
    expect(screen.getByText('Pubblicato')).toBeDefined()
  })
  it('mostra "Rifiutato" per rejected', () => {
    render(<PostStatusBadge status="rejected" />)
    expect(screen.getByText('Rifiutato')).toBeDefined()
  })
})
