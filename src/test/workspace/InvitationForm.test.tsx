import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import InvitationForm from '@/components/workspace/InvitationForm'

const mockCreateInvitation = vi.fn()

vi.mock('@/lib/invitations/actions', () => ({
  createInvitation: (...args: unknown[]) => mockCreateInvitation(...args),
}))

beforeEach(() => {
  vi.clearAllMocks()
  Object.defineProperty(window.navigator, 'clipboard', {
    configurable: true,
    value: { writeText: vi.fn().mockResolvedValue(undefined) },
  })
})

describe('InvitationForm', () => {
  it('renders an email input and submit button', () => {
    render(<InvitationForm workspaceId="ws-1" />)
    expect(screen.getByLabelText(/email del cliente/i)).toBeDefined()
    expect(screen.getByRole('button', { name: /genera invito/i })).toBeDefined()
  })

  it('calls createInvitation with workspace and email on submit', async () => {
    mockCreateInvitation.mockResolvedValue({
      token: 't1',
      url: 'https://example.test/register?invite=t1',
    })

    render(<InvitationForm workspaceId="ws-1" />)
    fireEvent.change(screen.getByLabelText(/email del cliente/i), {
      target: { value: 'new@client.com' },
    })
    fireEvent.click(screen.getByRole('button', { name: /genera invito/i }))

    await waitFor(() => {
      expect(mockCreateInvitation).toHaveBeenCalledWith('ws-1', 'new@client.com')
    })
  })

  it('shows the generated invite URL after success', async () => {
    mockCreateInvitation.mockResolvedValue({
      token: 't2',
      url: 'https://example.test/register?invite=t2',
    })

    render(<InvitationForm workspaceId="ws-1" />)
    fireEvent.change(screen.getByLabelText(/email del cliente/i), {
      target: { value: 'a@b.c' },
    })
    fireEvent.click(screen.getByRole('button', { name: /genera invito/i }))

    await waitFor(() => {
      const link = screen.getByLabelText(/link di invito/i) as HTMLInputElement
      expect(link.value).toBe('https://example.test/register?invite=t2')
    })
  })

  it('clears the email input after successful submit', async () => {
    mockCreateInvitation.mockResolvedValue({ token: 't3', url: 'https://x.y/z' })

    render(<InvitationForm workspaceId="ws-1" />)
    const input = screen.getByLabelText(/email del cliente/i) as HTMLInputElement
    fireEvent.change(input, { target: { value: 'x@y.z' } })
    fireEvent.click(screen.getByRole('button', { name: /genera invito/i }))

    await waitFor(() => {
      expect(input.value).toBe('')
    })
  })

  it('shows an alert on createInvitation failure', async () => {
    mockCreateInvitation.mockRejectedValue(new Error('Email già invitata'))

    render(<InvitationForm workspaceId="ws-1" />)
    fireEvent.change(screen.getByLabelText(/email del cliente/i), {
      target: { value: 'already@client.com' },
    })
    fireEvent.click(screen.getByRole('button', { name: /genera invito/i }))

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toContain('Email già invitata')
    })
  })

  it('Copia button swaps label to "Copiato" after clipboard.writeText', async () => {
    mockCreateInvitation.mockResolvedValue({ token: 't4', url: 'https://x.y/z' })

    render(<InvitationForm workspaceId="ws-1" />)
    fireEvent.change(screen.getByLabelText(/email del cliente/i), {
      target: { value: 'x@y.z' },
    })
    fireEvent.click(screen.getByRole('button', { name: /genera invito/i }))

    const copyBtn = await screen.findByRole('button', { name: /copia link/i })
    fireEvent.click(copyBtn)

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /copia link/i }).textContent).toMatch(
        /copiato/i,
      )
    })
    expect(window.navigator.clipboard.writeText).toHaveBeenCalledWith(
      'https://x.y/z',
    )
  })
})
