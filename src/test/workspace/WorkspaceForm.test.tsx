// src/test/workspace/WorkspaceForm.test.tsx
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import WorkspaceForm from '@/components/workspace/WorkspaceForm'

const mockCreateWorkspace = vi.fn()
vi.mock('@/lib/workspace/actions', () => ({
  createWorkspace: (...args: unknown[]) => mockCreateWorkspace(...args),
}))

beforeEach(() => vi.clearAllMocks())

describe('WorkspaceForm', () => {
  it('mostra il campo nome e il bottone crea', () => {
    render(<WorkspaceForm />)
    expect(screen.getByPlaceholderText(/nome cliente/i)).toBeDefined()
    expect(screen.getByRole('button', { name: 'Crea' })).toBeDefined()
  })

  it('chiama createWorkspace con il nome inserito', async () => {
    mockCreateWorkspace.mockResolvedValue(undefined)
    render(<WorkspaceForm />)
    fireEvent.change(screen.getByPlaceholderText(/nome cliente/i), {
      target: { value: 'Ristorante Roma' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Crea' }))
    await waitFor(() => {
      expect(mockCreateWorkspace).toHaveBeenCalledWith('Ristorante Roma')
    })
  })

  it('mostra errore se createWorkspace fallisce', async () => {
    mockCreateWorkspace.mockRejectedValue(new Error('DB error'))
    render(<WorkspaceForm />)
    fireEvent.change(screen.getByPlaceholderText(/nome cliente/i), {
      target: { value: 'Test' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Crea' }))
    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeDefined()
    })
  })
})
