// src/components/calendar/CalendarScreen.tsx
'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import CalendarHeader from './CalendarHeader'
import MonthGrid from './MonthGrid'
import DayDetailPanel from './DayDetailPanel'
import MobileDrawer from './MobileDrawer'
import { readFilterFromStorage, writeFilterToStorage } from './CalendarFilter'
import { fetchCalendarMonth } from '@/lib/calendar/actions'
import { formatDayTitle, groupEventsByDay } from '@/lib/calendar/dates'
import type { CalendarEntityType, CalendarEvent } from '@/lib/types'

interface Props {
  initialEvents: CalendarEvent[]
  initialYear: number
  initialMonth: number // 0-indexed
}

function isoOf(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${dd}`
}

const MOBILE_MQ = '(max-width: 1023px)'

export default function CalendarScreen({
  initialEvents,
  initialYear,
  initialMonth,
}: Props) {
  const [year, setYear] = useState(initialYear)
  const [month, setMonth] = useState(initialMonth)
  const [events, setEvents] = useState<CalendarEvent[]>(initialEvents)
  const [filter, setFilter] = useState<CalendarEntityType[]>([
    'post',
    'appointment',
    'idea',
  ])
  const [selectedIso, setSelectedIso] = useState(() => isoOf(new Date()))
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [, startTransition] = useTransition()

  const hasInteracted = useRef(false)

  // Hydrate filter from localStorage after mount (SSR-safe).
  useEffect(() => {
    setFilter(readFilterFromStorage())
  }, [])

  // Re-fetch when the month or filter changes. Skip the initial mount so we
  // don't discard the server-rendered initialEvents.
  const isFirstLoad = useRef(true)
  useEffect(() => {
    if (isFirstLoad.current) {
      isFirstLoad.current = false
      return
    }
    startTransition(async () => {
      const fresh = await fetchCalendarMonth({ year, month, types: filter })
      setEvents(fresh)
    })
  }, [year, month, filter])

  const today = new Date()

  function goPrev() {
    const prev = new Date(year, month - 1, 1)
    setYear(prev.getFullYear())
    setMonth(prev.getMonth())
  }
  function goNext() {
    const next = new Date(year, month + 1, 1)
    setYear(next.getFullYear())
    setMonth(next.getMonth())
  }
  function goToday() {
    setYear(today.getFullYear())
    setMonth(today.getMonth())
    setSelectedIso(isoOf(today))
    hasInteracted.current = true
  }

  function handleFilterChange(next: CalendarEntityType[]) {
    setFilter(next)
    writeFilterToStorage(next)
  }

  function handleSelectDay(iso: string) {
    setSelectedIso(iso)
    hasInteracted.current = true
    if (typeof window !== 'undefined' && window.matchMedia(MOBILE_MQ).matches) {
      setDrawerOpen(true)
    }
  }

  const grouped = groupEventsByDay(events)
  const selectedEvents = grouped.get(selectedIso) ?? []
  const selectedDate = new Date(`${selectedIso}T00:00:00`)

  const isMonthEmpty = events.length === 0 && filter.length === 3

  const titleIdDesktop = 'calendar-day-title-desktop'
  const titleIdMobile = 'calendar-day-title-mobile'

  return (
    <div>
      <CalendarHeader
        year={year}
        month={month}
        today={today}
        filter={filter}
        onPrev={goPrev}
        onNext={goNext}
        onToday={goToday}
        onFilterChange={handleFilterChange}
      />

      {/*
        Live region: announces the selected day and event count. We only
        populate it AFTER the user has interacted, so that the initial page
        load isn't announced as a state change. The announcement uses the
        Italian formatted date, not the raw ISO string.
      */}
      <div aria-live="polite" className="sr-only">
        {hasInteracted.current
          ? `Giorno selezionato: ${formatDayTitle(selectedDate)}, ${selectedEvents.length} ${selectedEvents.length === 1 ? 'evento' : 'eventi'}`
          : ''}
      </div>

      {isMonthEmpty ? (
        <div className="rounded-[12px] border border-dashed border-[var(--border-hover)] bg-[var(--surface)] p-12 text-center">
          <p className="mb-1 text-[16px] font-semibold">
            Nessun evento questo mese
          </p>
          <p className="mb-4 text-[13px] text-[var(--text-muted)]">
            Programma il primo post, appuntamento o idea per cominciare.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
          <div className="hidden lg:block">
            <DayDetailPanel
              day={selectedDate}
              events={selectedEvents}
              titleId={titleIdDesktop}
            />
          </div>
          <MonthGrid
            year={year}
            month={month}
            today={today}
            selectedIso={selectedIso}
            events={events}
            onSelectDay={handleSelectDay}
          />
        </div>
      )}

      <MobileDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        labelledBy={titleIdMobile}
      >
        <DayDetailPanel
          day={selectedDate}
          events={selectedEvents}
          titleId={titleIdMobile}
        />
      </MobileDrawer>
    </div>
  )
}
