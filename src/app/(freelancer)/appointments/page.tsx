import { createClient } from '@/lib/supabase/server'
import { getWorkspaces, getActiveWorkspace } from '@/lib/workspace/queries'
import { getSlots } from '@/lib/appointments/queries'
import SlotForm from '@/components/appointments/SlotForm'
import SlotList from '@/components/appointments/SlotList'

export default async function AppointmentsPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  const [workspaces, activeWorkspace] = await Promise.all([
    getWorkspaces(),
    getActiveWorkspace(),
  ])

  if (!activeWorkspace) {
    return (
      <div className="max-w-2xl">
        <h1 className="text-2xl font-semibold text-[var(--text-primary)]">Appuntamenti</h1>
        <p className="mt-4 text-sm text-[var(--text-muted)]">
          Nessun workspace attivo. Crea un workspace nella pagina Clienti.
        </p>
      </div>
    )
  }

  const slots = await getSlots(activeWorkspace.id)

  return (
    <div className="max-w-2xl">
      <div className="animate-mount mb-2">
        <h1 className="font-display text-3xl font-bold tracking-tighter text-[var(--text-primary)]">
          Appuntamenti
        </h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">Workspace: {activeWorkspace.name}</p>
      </div>

      {workspaces.length > 1 && (
        <div className="animate-mount mb-6 flex flex-wrap gap-2" style={{ animationDelay: '40ms' }}>
          {workspaces.map((ws) => (
            <span
              key={ws.id}
              className="rounded-[9999px] border px-3 py-1 text-xs transition-colors"
              style={{
                borderColor: ws.id === activeWorkspace.id ? 'var(--accent)' : 'var(--border)',
                color: ws.id === activeWorkspace.id ? 'var(--accent)' : 'var(--text-muted)',
                background: ws.id === activeWorkspace.id ? 'var(--accent-subtle)' : 'transparent',
              }}
            >
              {ws.name}
            </span>
          ))}
        </div>
      )}

      <section
        className="animate-mount mb-8 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-6"
        style={{ animationDelay: '80ms', boxShadow: '0 2px 12px rgba(0,0,0,0.3)' }}
      >
        <h2 className="mb-4 text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
          Proponi data
        </h2>
        <SlotForm workspaceId={activeWorkspace.id} />
      </section>

      <section className="animate-mount" style={{ animationDelay: '120ms' }}>
        <h2 className="mb-3 text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
          Slot ({slots.length})
        </h2>
        <SlotList slots={slots} currentUserId={user.id} isFreelancer={true} />
      </section>
    </div>
  )
}
