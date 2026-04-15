import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { vi } from 'vitest'
import SlotList from '@/components/appointments/SlotList'
import type { AppointmentSlot } from '@/lib/types'

vi.mock('@/lib/appointments/actions', () => ({
  confirmSlot: vi.fn(),
  cancelSlot: vi.fn(),
}))

import { confirmSlot, cancelSlot } from '@/lib/appointments/actions'

const SLOT: AppointmentSlot = {
  id: 'slot-1',
  workspace_id: 'ws-1',
  proposed_by_id: 'client-1',
  datetime: '2026-05-01T10:00:00Z',
  duration_minutes: 60,
  location: 'Via Roma 1',
  notes: null,
  status: 'proposed',
  created_at: '2026-04-15T10:00:00Z',
}

describe('SlotList', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mostra messaggio vuoto se non ci sono slot', () => {
    render(<SlotList slots={[]} currentUserId="user-1" isFreelancer={true} />)
    expect(screen.getByText(/Nessun appuntamento/i)).toBeInTheDocument()
  })

  it('mostra data, durata e luogo dello slot', () => {
    render(<SlotList slots={[SLOT]} currentUserId="user-1" isFreelancer={true} />)
    expect(screen.getByText(/Via Roma 1/i)).toBeInTheDocument()
    expect(screen.getByText(/60 min/i)).toBeInTheDocument()
  })

  it('mostra Conferma se lo slot è proposed e proposto da altri', () => {
    render(<SlotList slots={[SLOT]} currentUserId="user-1" isFreelancer={true} />)
    expect(screen.getByRole('button', { name: /Conferma/i })).toBeInTheDocument()
  })

  it('non mostra Conferma se lo slot è già confirmed', () => {
    render(
      <SlotList slots={[{ ...SLOT, status: 'confirmed' }]} currentUserId="user-1" isFreelancer={true} />
    )
    expect(screen.queryByRole('button', { name: /Conferma/i })).not.toBeInTheDocument()
  })

  it('chiama confirmSlot al click su Conferma', async () => {
    vi.mocked(confirmSlot).mockResolvedValue(undefined)
    render(<SlotList slots={[SLOT]} currentUserId="user-1" isFreelancer={true} />)

    fireEvent.click(screen.getByRole('button', { name: /Conferma/i }))

    await waitFor(() => {
      expect(confirmSlot).toHaveBeenCalledWith('slot-1')
    })
  })
})
