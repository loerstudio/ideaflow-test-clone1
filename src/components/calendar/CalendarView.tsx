// src/components/calendar/CalendarView.tsx
'use client'

import { useState } from 'react'
import CalendarDay from './CalendarDay'
import type { PostWithVersions } from '@/lib/types'

const DAYS = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom']

interface Props {
  posts: PostWithVersions[]
}

export default function CalendarView({ posts }: Props) {
  const [current, setCurrent] = useState(() => {
    const d = new Date()
    return new Date(d.getFullYear(), d.getMonth(), 1)
  })

  const year = current.getFullYear()
  const month = current.getMonth()

  // Primo giorno della settimana (lunedì = 0)
  const firstDayOfWeek = (new Date(year, month, 1).getDay() + 6) % 7
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const cells: (number | null)[] = [
    ...Array<null>(firstDayOfWeek).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]
  while (cells.length % 7 !== 0) cells.push(null)

  const today = new Date()

  function getPostsForDay(day: number): PostWithVersions[] {
    return posts.filter((p) => {
      if (!p.scheduled_at) return false
      const d = new Date(p.scheduled_at)
      return (
        d.getFullYear() === year &&
        d.getMonth() === month &&
        d.getDate() === day
      )
    })
  }

  const monthLabel = current.toLocaleString('it-IT', {
    month: 'long',
    year: 'numeric',
  })

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-semibold capitalize text-[var(--text-primary)]">
          {monthLabel}
        </h2>
        <div className="flex gap-1">
          <button
            onClick={() => setCurrent(new Date(year, month - 1, 1))}
            className="rounded-[8px] border border-[var(--border)] px-3 py-1 text-sm text-[var(--text-muted)] hover:bg-[var(--surface)]"
          >
            ←
          </button>
          <button
            onClick={() => setCurrent(new Date(today.getFullYear(), today.getMonth(), 1))}
            className="rounded-[8px] border border-[var(--border)] px-3 py-1 text-sm text-[var(--text-muted)] hover:bg-[var(--surface)]"
          >
            Oggi
          </button>
          <button
            onClick={() => setCurrent(new Date(year, month + 1, 1))}
            className="rounded-[8px] border border-[var(--border)] px-3 py-1 text-sm text-[var(--text-muted)] hover:bg-[var(--surface)]"
          >
            →
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-[8px] border border-[var(--border)]">
        <div className="grid grid-cols-7 border-b border-[var(--border)] bg-[var(--surface)]">
          {DAYS.map((d) => (
            <div
              key={d}
              className="p-2 text-center text-xs font-medium text-[var(--text-muted)]"
            >
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 divide-x divide-y divide-[var(--border)]">
          {cells.map((day, i) => (
            <CalendarDay
              key={i}
              day={day}
              isToday={
                day !== null &&
                day === today.getDate() &&
                month === today.getMonth() &&
                year === today.getFullYear()
              }
              posts={day ? getPostsForDay(day) : []}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
