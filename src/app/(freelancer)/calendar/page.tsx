import Link from 'next/link'
import { getActiveWorkspace } from '@/lib/workspace/queries'
import { getCalendarEvents } from '@/lib/calendar/queries'
import { monthEnd, monthStart } from '@/lib/calendar/dates'
import CalendarScreen from '@/components/calendar/CalendarScreen'

export const metadata = {
  title: 'Calendario — IdeaFlow',
  description: 'Pianifica post, appuntamenti e idee del tuo workspace.',
}

export default async function CalendarPage() {
  const workspace = await getActiveWorkspace()

  if (!workspace) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center animate-mount">
        <p className="mb-4 text-[var(--text-muted)]">
          Nessun workspace selezionato.
        </p>
        <Link
          href="/clients"
          className="cursor-pointer rounded-full px-4 py-2 text-sm font-semibold text-white transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--background)]"
          style={{ background: 'linear-gradient(135deg, #8B47D6, #6D28D9)' }}
        >
          Crea il tuo primo workspace
        </Link>
      </div>
    )
  }

  const today = new Date()
  const year = today.getFullYear()
  const month = today.getMonth()

  const initialEvents = await getCalendarEvents({
    workspaceId: workspace.id,
    monthStart: monthStart(year, month),
    monthEnd: monthEnd(year, month),
    types: ['post', 'appointment', 'idea'],
  })

  return (
    <div className="animate-mount">
      <CalendarScreen
        initialEvents={initialEvents}
        initialYear={year}
        initialMonth={month}
      />
    </div>
  )
}
