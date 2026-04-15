import { render, screen } from '@testing-library/react'
import MessageList from '@/components/chat/MessageList'
import type { Message } from '@/lib/types'

const BASE: Message = {
  id: '1',
  workspace_id: 'ws-1',
  sender_id: 'user-1',
  content: 'Ciao!',
  read_at: null,
  created_at: '2026-04-15T10:00:00Z',
}

describe('MessageList', () => {
  it('mostra messaggio vuoto quando non ci sono messaggi', () => {
    render(<MessageList messages={[]} currentUserId="user-1" />)
    expect(screen.getByText(/Nessun messaggio/i)).toBeInTheDocument()
  })

  it('allinea a destra i messaggi propri', () => {
    render(<MessageList messages={[BASE]} currentUserId="user-1" />)
    const wrapper = screen.getByText('Ciao!').closest('[class*="justify-end"]')
    expect(wrapper).toBeInTheDocument()
  })

  it('allinea a sinistra i messaggi altrui', () => {
    const msg: Message = { ...BASE, sender_id: 'user-2' }
    render(<MessageList messages={[msg]} currentUserId="user-1" />)
    const wrapper = screen.getByText('Ciao!').closest('[class*="justify-start"]')
    expect(wrapper).toBeInTheDocument()
  })
})
