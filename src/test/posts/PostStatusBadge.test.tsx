// src/test/posts/PostStatusBadge.test.tsx
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import PostStatusBadge from '@/components/posts/PostStatusBadge'

describe('PostStatusBadge', () => {
  it('mostra "Bozza" per draft', () => {
    render(<PostStatusBadge status="draft" />)
    expect(screen.getByText('Bozza')).toBeDefined()
  })
  it('mostra "In review" per submitted', () => {
    render(<PostStatusBadge status="submitted" />)
    expect(screen.getByText('In review')).toBeDefined()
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
