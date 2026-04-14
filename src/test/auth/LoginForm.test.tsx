import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import LoginForm from '@/components/auth/LoginForm'

const mockPush = vi.fn()
const mockRefresh = vi.fn()

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, refresh: mockRefresh }),
}))

const mockSignIn = vi.fn()
const mockGetUser = vi.fn()
const mockFrom = vi.fn()

vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    auth: {
      signInWithPassword: mockSignIn,
      getUser: mockGetUser,
    },
    from: mockFrom,
  }),
}))

beforeEach(() => {
  vi.clearAllMocks()
})

describe('LoginForm', () => {
  it('mostra i campi email e password', () => {
    render(<LoginForm />)
    expect(screen.getByLabelText('Email')).toBeDefined()
    expect(screen.getByLabelText('Password')).toBeDefined()
    expect(screen.getByRole('button', { name: 'Accedi' })).toBeDefined()
  })

  it('mostra errore con credenziali errate', async () => {
    mockSignIn.mockResolvedValue({ error: { message: 'Invalid credentials' } })

    render(<LoginForm />)
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'test@test.com' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'sbagliata' } })
    fireEvent.click(screen.getByRole('button', { name: 'Accedi' }))

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toBe('Email o password non corretti.')
    })
  })

  it('reindirizza freelancer a /dashboard', async () => {
    mockSignIn.mockResolvedValue({ error: null })
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-1' } } })
    mockFrom.mockReturnValue({
      select: () => ({
        eq: () => ({
          single: () => Promise.resolve({ data: { role: 'freelancer' } }),
        }),
      }),
    })

    render(<LoginForm />)
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'f@test.com' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'pass123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Accedi' }))

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/dashboard')
    })
  })

  it('reindirizza client a /client/calendar', async () => {
    mockSignIn.mockResolvedValue({ error: null })
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-2' } } })
    mockFrom.mockReturnValue({
      select: () => ({
        eq: () => ({
          single: () => Promise.resolve({ data: { role: 'client' } }),
        }),
      }),
    })

    render(<LoginForm />)
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'c@test.com' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'pass123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Accedi' }))

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/client/calendar')
    })
  })
})
