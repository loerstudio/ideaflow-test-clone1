// src/components/chat/UnreadBadge.tsx
'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'

interface Props {
  initialCount: number
  workspaceIds: string[]
  currentUserId: string
}

export default function UnreadBadge({ initialCount, workspaceIds, currentUserId }: Props) {
  const [count, setCount] = useState(initialCount)

  useEffect(() => {
    setCount(initialCount)
  }, [initialCount])

  useEffect(() => {
    if (workspaceIds.length === 0) return

    const supabase = createClient()
    const channel = supabase
      .channel('chat-unread')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        (payload) => {
          const msg = payload.new as { workspace_id: string; sender_id: string }
          if (workspaceIds.includes(msg.workspace_id) && msg.sender_id !== currentUserId) {
            setCount((c) => c + 1)
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [workspaceIds, currentUserId])

  if (count === 0) return null

  return (
    <span className="ml-auto min-w-[18px] rounded-[9999px] bg-red-500 px-1.5 py-0.5 text-center text-[10px] font-bold leading-none text-white">
      {count > 99 ? '99+' : count}
    </span>
  )
}
