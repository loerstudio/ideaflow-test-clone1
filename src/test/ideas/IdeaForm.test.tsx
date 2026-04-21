import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { vi } from 'vitest'
import IdeaForm from '@/components/ideas/IdeaForm'

vi.mock('@/lib/ideas/actions', () => ({
  submitIdea: vi.fn(),
}))

import { submitIdea } from '@/lib/ideas/actions'

describe('IdeaForm', () => {
  beforeEach(() => vi.clearAllMocks())

  it('richiede titolo e descrizione', () => {
    render(<IdeaForm workspaceId="ws-1" />)
    const inputs = screen.getAllByRole('textbox')
    expect(inputs[0]).toBeRequired()
    expect(inputs[1]).toBeRequired()
  })

  it('chiama submitIdea con i valori corretti (deadline=null) e azzera il form', async () => {
    vi.mocked(submitIdea).mockResolvedValue(undefined)
    render(<IdeaForm workspaceId="ws-1" />)

    fireEvent.change(screen.getByPlaceholderText(/Titolo/i), {
      target: { value: 'Video tutorial' },
    })
    fireEvent.change(screen.getByPlaceholderText(/Descrizione/i), {
      target: { value: 'Come usare il prodotto' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Proponi/i }))

    await waitFor(() => {
      expect(submitIdea).toHaveBeenCalledWith({
        workspaceId: 'ws-1',
        title: 'Video tutorial',
        description: 'Come usare il prodotto',
        platform: null,
        deadline: null,
      })
      expect(screen.getByPlaceholderText(/Titolo/i)).toHaveValue('')
    })
  })

  it('passa deadline a submitIdea quando fornita', async () => {
    vi.mocked(submitIdea).mockResolvedValue(undefined)
    render(<IdeaForm workspaceId="ws-1" />)

    fireEvent.change(screen.getByPlaceholderText(/Titolo/i), {
      target: { value: 'T' },
    })
    fireEvent.change(screen.getByPlaceholderText(/Descrizione/i), {
      target: { value: 'D' },
    })
    fireEvent.change(screen.getByLabelText(/scadenza/i), {
      target: { value: '2026-05-20' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Proponi/i }))

    await waitFor(() => {
      expect(submitIdea).toHaveBeenCalledWith(
        expect.objectContaining({ deadline: '2026-05-20' }),
      )
    })
  })

  it('mostra errore se submitIdea fallisce', async () => {
    vi.mocked(submitIdea).mockRejectedValue(new Error('Non autenticato'))
    render(<IdeaForm workspaceId="ws-1" />)

    fireEvent.change(screen.getByPlaceholderText(/Titolo/i), { target: { value: 'Test' } })
    fireEvent.change(screen.getByPlaceholderText(/Descrizione/i), { target: { value: 'Desc' } })
    fireEvent.click(screen.getByRole('button', { name: /Proponi/i }))

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Non autenticato')
    })
  })
})
