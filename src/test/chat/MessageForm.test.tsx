import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { vi } from 'vitest'
import MessageForm from '@/components/chat/MessageForm'

vi.mock('@/lib/chat/actions', () => ({
  sendMessage: vi.fn(),
}))

import { sendMessage } from '@/lib/chat/actions'

describe('MessageForm', () => {
  beforeEach(() => vi.clearAllMocks())

  it('disabilita il bottone se il campo è vuoto', () => {
    render(<MessageForm workspaceId="ws-1" />)
    expect(screen.getByRole('button')).toBeDisabled()
  })

  it('chiama sendMessage e svuota il campo', async () => {
    vi.mocked(sendMessage).mockResolvedValue(undefined)
    render(<MessageForm workspaceId="ws-1" />)

    fireEvent.change(screen.getByPlaceholderText(/Scrivi un messaggio/i), {
      target: { value: 'Ciao freelancer!' },
    })
    fireEvent.click(screen.getByRole('button'))

    await waitFor(() => {
      expect(sendMessage).toHaveBeenCalledWith('ws-1', 'Ciao freelancer!')
      expect(screen.getByPlaceholderText(/Scrivi un messaggio/i)).toHaveValue('')
    })
  })
})
