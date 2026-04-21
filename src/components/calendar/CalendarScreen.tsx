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
  const desktopPanelRef = useRef<HTMLDivElement | null>(null)
  // Set to true by handleSelectDay so the next render can move focus into
  // the desktop panel. Reset inside the effect once focus has been handed off.
  const pendingDesktopFocus = useRef(false)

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
    const alreadyOnToday =
      year === today.getFullYear() && month === today.getMonth()
    if (alreadyOnToday && selectedIso === isoOf(today)) return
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
    const isMobile =
      typeof window !== 'undefined' && window.matchMedia(MOBILE_MQ).matches
    if (isMobile) {
      setDrawerOpen(true)
    } else {
      // On desktop, schedule focus transfer into the panel so keyboard users
      // land on the newly revealed content (spec §7). The MobileDrawer handles
      // its own focus on mobile via initial-focus on the close button.
      pendingDesktopFocus.current = true
    }
  }

  // After the panel re-renders with the selected day's events, move focus to
  // the first event link (or to the empty-state container as a fallback).
  useEffect(() => {
    if (!pendingDesktopFocus.current) return
    pendingDesktopFocus.current = false
    const panel = desktopPanelRef.current
    if (!panel) return
    const firstLink = panel.querySelector<HTMLAnchorElement>('a[href]')
    if (firstLink) {
      firstLink.focus()
      return
    }
    // Empty day: focus the heading so SR reads the day title on landing.
    const heading = panel.querySelector<HTMLHeadingElement>('h2')
    if (heading) {
      heading.setAttribute('tabindex', '-1')
      heading.focus()
    }
  }, [selectedIso, events])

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
          <div ref={desktopPanelRef} className="hidden lg:block">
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
