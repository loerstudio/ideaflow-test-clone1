import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import RegisterForm from '@/components/auth/RegisterForm'

const mockPush = vi.fn()
const mockRefresh = vi.fn()

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, refresh: mockRefresh }),
}))

const mockSignUp = vi.fn()
const mockFrom = vi.fn()

vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    auth: { signUp: mockSignUp },
    from: mockFrom,
  }),
}))

const mockSetPendingInvite = vi.fn()
const mockAcceptInvitationByToken = vi.fn()

vi.mock('@/lib/invitations/pending', () => ({
  setPendingInvite: (...args: unknown[]) => mockSetPendingInvite(...args),
}))
vi.mock('@/lib/invitations/actions', () => ({
  acceptInvitationByToken: (...args: unknown[]) => mockAcceptInvitationByToken(...args),
}))

beforeEach(() => {
  vi.clearAllMocks()
  // Default: updates succeed silently (role safety-net path).
  mockFrom.mockReturnValue({
    update: () => ({ eq: () => Promise.resolve({ error: null }) }),
  })
})

function fillForm({
  email = 'gianni@example.com',
  password = 'password123',
  name = 'Gianni',
}: { email?: string; password?: string; name?: string } = {}) {
  fireEvent.change(screen.getByLabelText('Nome'), { target: { value: name } })
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: email } })
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: password } })
}

describe('RegisterForm', () => {
  it('renders the form with role selector, email, and password fields', () => {
    render(<RegisterForm />)
    expect(screen.getByLabelText('Email')).toBeDefined()
    expect(screen.getByLabelText('Password')).toBeDefined()
    expect(screen.getByRole('button', { name: /crea account/i })).toBeDefined()
  })

  it('shows "Controlla la tua email" panel when Supabase returns user with no session', async () => {
    mockSignUp.mockResolvedValue({
      data: {
        user: { id: 'u1', email: 'gianni@example.com' },
        session: null,
      },
      error: null,
    })

    render(<RegisterForm />)
    fillForm({ email: 'gianni@example.com' })
    fireEvent.click(screen.getByRole('button', { name: /crea account/i }))

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { level: 2, name: /controlla la tua email/i }),
      ).toBeDefined()
    })
    expect(screen.getByText('gianni@example.com')).toBeDefined()
    expect(mockPush).not.toHaveBeenCalled()
  })

  it('moves focus to the success-panel heading after signup with no session', async () => {
    mockSignUp.mockResolvedValue({
      data: { user: { id: 'u1' }, session: null },
      error: null,
    })

    render(<RegisterForm />)
    fillForm()
    fireEvent.click(screen.getByRole('button', { name: /crea account/i }))

    await waitFor(() => {
      const heading = screen.getByRole('heading', {
        level: 2,
        name: /controlla la tua email/i,
      })
      expect(document.activeElement).toBe(heading)
    })
  })

  it('redirects freelancer to /dashboard when session is present after signUp', async () => {
    mockSignUp.mockResolvedValue({
      data: {
        user: { id: 'u1' },
        session: { access_token: 'x' },
      },
      error: null,
    })

    render(<RegisterForm />)
    fillForm()
    fireEvent.click(screen.getByRole('button', { name: /crea account/i }))

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/dashboard')
    })
  })

  it('shows error alert and does NOT render the confirm panel when Supabase returns error', async () => {
    mockSignUp.mockResolvedValue({
      data: { user: null, session: null },
      error: { message: 'User already registered' },
    })

    render(<RegisterForm />)
    fillForm()
    fireEvent.click(screen.getByRole('button', { name: /crea account/i }))

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toContain('User already registered')
    })
    expect(screen.queryByRole('heading', { name: /controlla la tua email/i })).toBeNull()
  })

  it('exposes a "Torna al login" link on the confirm panel', async () => {
    mockSignUp.mockResolvedValue({
      data: { user: { id: 'u1' }, session: null },
      error: null,
    })

    render(<RegisterForm />)
    fillForm()
    fireEvent.click(screen.getByRole('button', { name: /crea account/i }))

    await waitFor(() => {
      const link = screen.getByRole('link', { name: /torna al login/i })
      expect(link.getAttribute('href')).toBe('/login')
    })
  })

  it('stashes the invite token via setPendingInvite when signup returns no session', async () => {
    mockSignUp.mockResolvedValue({
      data: { user: { id: 'u1' }, session: null },
      error: null,
    })
    mockSetPendingInvite.mockResolvedValue(undefined)

    render(<RegisterForm inviteToken="inv-xyz" />)
    fillForm()
    fireEvent.click(screen.getByRole('button', { name: /crea account/i }))

    await waitFor(() => {
      expect(mockSetPendingInvite).toHaveBeenCalledWith('inv-xyz')
    })
  })

  it('auto-accepts the invite after signup when a client session is returned immediately', async () => {
    mockSignUp.mockResolvedValue({
      data: { user: { id: 'u1' }, session: { access_token: 'x' } },
      error: null,
    })
    mockAcceptInvitationByToken.mockResolvedValue('ws-42')

    render(<RegisterForm inviteToken="inv-abc" initialRole="client" lockRole />)
    fillForm()
    fireEvent.click(screen.getByRole('button', { name: /crea account/i }))

    await waitFor(() => {
      expect(mockAcceptInvitationByToken).toHaveBeenCalledWith('inv-abc')
    })
    expect(mockPush).toHaveBeenCalledWith('/client/calendar')
  })

  it('renders the workspace name helper when invited', () => {
    render(
      <RegisterForm
        initialRole="client"
        lockRole
        lockEmail
        initialEmail="client@example.com"
        inviteToken="inv-1"
        inviteWorkspaceName="Studio Rossi"
      />,
    )
    expect(screen.getByText(/Studio Rossi/)).toBeDefined()
    const emailInput = screen.getByLabelText('Email') as HTMLInputElement
    expect(emailInput.readOnly).toBe(true)
  })
})
