import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { vi } from 'vitest'
import SlotForm from '@/components/appointments/SlotForm'

vi.mock('@/lib/appointments/actions', () => ({
  proposeSlot: vi.fn(),
}))

import { proposeSlot } from '@/lib/appointments/actions'

describe('SlotForm', () => {
  beforeEach(() => vi.clearAllMocks())

  it('rende il campo data e il bottone Proponi', () => {
    render(<SlotForm workspaceId="ws-1" />)
    expect(screen.getByLabelText(/Data e ora/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Proponi/i })).toBeInTheDocument()
  })

  it('chiama proposeSlot con i valori corretti', async () => {
    vi.mocked(proposeSlot).mockResolvedValue(undefined)
    render(<SlotForm workspaceId="ws-1" />)

    fireEvent.change(screen.getByLabelText(/Data e ora/i), {
      target: { value: '2026-05-01T10:00' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Proponi/i }))

    await waitFor(() => {
      expect(proposeSlot).toHaveBeenCalledWith(
        expect.objectContaining({
          workspaceId: 'ws-1',
          datetime: '2026-05-01T10:00',
          durationMinutes: 60,
        })
      )
    })
  })

  it('mostra errore se proposeSlot fallisce', async () => {
    vi.mocked(proposeSlot).mockRejectedValue(new Error('Non autenticato'))
    render(<SlotForm workspaceId="ws-1" />)

    fireEvent.change(screen.getByLabelText(/Data e ora/i), {
      target: { value: '2026-05-01T10:00' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Proponi/i }))

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Non autenticato')
    })
  })
})
