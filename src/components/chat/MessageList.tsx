// src/components/chat/MessageList.tsx
'use client'

import { useEffect, useRef } from 'react'
import type { Message } from '@/lib/types'

interface Props {
  messages: Message[]
  currentUserId: string
}

export default function MessageList({ messages, currentUserId }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (typeof bottomRef.current?.scrollIntoView === 'function') {
      bottomRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages])

  if (messages.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-[var(--text-muted)]">
        Nessun messaggio. Scrivi qualcosa!
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {messages.map((msg) => {
        const isOwn = msg.sender_id === currentUserId
        return (
          <div key={msg.id} className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[70%] rounded-[12px] px-4 py-2 text-sm ${
                isOwn ? 'text-white' : 'bg-[var(--surface-2)] text-[var(--text-primary)]'
              }`}
              style={
                isOwn
                  ? { background: 'linear-gradient(135deg, var(--accent), var(--accent-dark))' }
                  : {}
              }
            >
              <p>{msg.content}</p>
              <p
                className={`mt-0.5 text-[10px] ${
                  isOwn ? 'text-white/60' : 'text-[var(--text-muted)]'
                }`}
              >
                {new Date(msg.created_at).toLocaleTimeString('it-IT', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>
          </div>
        )
      })}
      <div ref={bottomRef} />
    </div>
  )
}
