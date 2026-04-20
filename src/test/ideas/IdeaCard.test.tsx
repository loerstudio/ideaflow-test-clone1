import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { vi } from 'vitest'
import IdeaCard from '@/components/ideas/IdeaCard'
import type { VideoIdea } from '@/lib/types'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }),
}))

vi.mock('@/lib/ideas/actions', () => ({
  reviewIdea: vi.fn(),
  deleteIdea: vi.fn(),
}))

import { reviewIdea } from '@/lib/ideas/actions'

const IDEA: VideoIdea = {
  id: 'idea-1',
  workspace_id: 'ws-1',
  client_id: 'client-1',
  title: 'Tutorial prodotto',
  description: 'Video su come usare il prodotto',
  platform: 'instagram',
  status: 'pending',
  freelancer_note: null,
  created_at: '2026-04-15T10:00:00Z',
}

describe('IdeaCard', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mostra titolo, descrizione e piattaforma', () => {
    render(<IdeaCard idea={IDEA} />)
    expect(screen.getByText('Tutorial prodotto')).toBeInTheDocument()
    expect(screen.getByText('Video su come usare il prodotto')).toBeInTheDocument()
    expect(screen.getByText(/instagram/i)).toBeInTheDocument()
  })

  it('mostra i bottoni Approva e Rifiuta per idee pending', () => {
    render(<IdeaCard idea={IDEA} />)
    expect(screen.getByRole('button', { name: /Approva/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Rifiuta/i })).toBeInTheDocument()
  })

  it('non mostra i bottoni di azione per idee già revisionate', () => {
    render(<IdeaCard idea={{ ...IDEA, status: 'approved' }} />)
    expect(screen.queryByRole('button', { name: /Approva/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Rifiuta/i })).not.toBeInTheDocument()
  })

  it('chiama reviewIdea con approved al click su Approva', async () => {
    vi.mocked(reviewIdea).mockResolvedValue(undefined)
    render(<IdeaCard idea={IDEA} />)
    fireEvent.click(screen.getByRole('button', { name: /Approva/i }))
    await waitFor(() => {
      expect(reviewIdea).toHaveBeenCalledWith({
        ideaId: 'idea-1',
        status: 'approved',
        freelancerNote: null,
      })
    })
  })
})
