// src/components/chat/MessageForm.tsx
'use client'

import { useState } from 'react'
import { Send } from 'lucide-react'
import { sendMessage } from '@/lib/chat/actions'

interface Props {
  workspaceId: string
}

export default function MessageForm({ workspaceId }: Props) {
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!content.trim()) return
    setLoading(true)
    try {
      await sendMessage(workspaceId, content)
      setContent('')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
      <input
        type="text"
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="Scrivi un messaggio..."
        aria-label="Messaggio"
        className="flex-1 rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] transition-colors"
      />
      <button
        type="submit"
        disabled={loading || !content.trim()}
        className="cursor-pointer rounded-[8px] px-3 py-2 text-white transition-all disabled:opacity-50"
        style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent-dark))' }}
        aria-label="Invia messaggio"
      >
        <Send size={16} />
      </button>
    </form>
  )
}
