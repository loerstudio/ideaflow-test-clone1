// src/test/posts/PostEditor.test.tsx
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import PostEditor from '@/components/posts/PostEditor'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}))

const mockCreatePost = vi.fn()
vi.mock('@/lib/posts/actions', () => ({
  createPost: (...args: unknown[]) => mockCreatePost(...args),
}))

beforeEach(() => vi.clearAllMocks())

describe('PostEditor', () => {
  it('mostra il campo titolo e il bottone salva', () => {
    render(<PostEditor workspaceId="ws-1" />)
    expect(screen.getByLabelText('Titolo')).toBeDefined()
    expect(screen.getByRole('button', { name: 'Salva post' })).toBeDefined()
  })

  it('mostra errore se si salva senza selezionare piattaforme', async () => {
    render(<PostEditor workspaceId="ws-1" />)
    fireEvent.change(screen.getByLabelText('Titolo'), {
      target: { value: 'Post di test' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Salva post' }))
    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toContain('piattaforma')
    })
  })

  it('chiama createPost quando il form è valido', async () => {
    mockCreatePost.mockResolvedValue(undefined)
    render(<PostEditor workspaceId="ws-1" />)

    fireEvent.change(screen.getByLabelText('Titolo'), {
      target: { value: 'Post di test' },
    })
    // Seleziona Instagram
    fireEvent.click(screen.getByText('Instagram'))
    fireEvent.click(screen.getByRole('button', { name: 'Salva post' }))

    await waitFor(() => {
      expect(mockCreatePost).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Post di test',
          workspace_id: 'ws-1',
          versions: expect.arrayContaining([
            expect.objectContaining({ platform: 'instagram' }),
          ]),
        })
      )
    })
  })
})
