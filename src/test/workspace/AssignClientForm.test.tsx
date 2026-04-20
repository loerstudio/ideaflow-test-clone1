import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { vi } from 'vitest'
import AssignClientForm from '@/components/workspace/AssignClientForm'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }),
}))

vi.mock('@/lib/workspace/actions', () => ({
  assignClient: vi.fn(),
}))

import { assignClient } from '@/lib/workspace/actions'

describe('AssignClientForm', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mostra errore quando assignClient fallisce', async () => {
    vi.mocked(assignClient).mockRejectedValue(
      new Error('Nessun utente trovato con questa email')
    )
    render(<AssignClientForm workspaceId="ws-1" />)

    fireEvent.change(screen.getByPlaceholderText('email@cliente.com'), {
      target: { value: 'unknown@test.com' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Associa cliente/i }))

    await waitFor(() => {
      expect(
        screen.getByText('Nessun utente trovato con questa email')
      ).toBeInTheDocument()
    })
  })

  it('azzera il campo email al successo', async () => {
    vi.mocked(assignClient).mockResolvedValue(undefined)
    render(<AssignClientForm workspaceId="ws-1" />)

    const input = screen.getByPlaceholderText('email@cliente.com')
    fireEvent.change(input, { target: { value: 'client@test.com' } })
    fireEvent.click(screen.getByRole('button', { name: /Associa cliente/i }))

    await waitFor(() => {
      expect(input).toHaveValue('')
    })
  })
})
