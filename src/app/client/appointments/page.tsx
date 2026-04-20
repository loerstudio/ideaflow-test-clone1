import { createClient } from '@/lib/supabase/server'
import { getClientWorkspace } from '@/lib/workspace/queries'
import { getSlots } from '@/lib/appointments/queries'
import SlotForm from '@/components/appointments/SlotForm'
import SlotList from '@/components/appointments/SlotList'

export default async function ClientAppointmentsPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  const workspace = await getClientWorkspace()

  if (!workspace) {
    return (
      <div>
        <h1 className="text-2xl font-semibold text-[var(--text-primary)]">Appuntamenti</h1>
        <p className="mt-4 text-sm text-[var(--text-muted)]">
          Non sei ancora associato a un workspace. Contatta il tuo freelancer.
        </p>
      </div>
    )
  }

  const slots = await getSlots(workspace.id)

  return (
    <div className="max-w-2xl">
      <div className="animate-mount mb-2">
        <h1 className="font-display text-3xl font-bold tracking-tighter text-[var(--text-primary)]">
          Appuntamenti
        </h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">Workspace: {workspace.name}</p>
      </div>

      <section
        className="animate-mount mb-8 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-6"
        style={{ animationDelay: '60ms', boxShadow: '0 2px 12px rgba(0,0,0,0.3)' }}
      >
        <h2 className="mb-4 text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
          Proponi data
        </h2>
        <SlotForm workspaceId={workspace.id} />
      </section>

      <section className="animate-mount" style={{ animationDelay: '100ms' }}>
        <h2 className="mb-3 text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
          Slot ({slots.length})
        </h2>
        <SlotList slots={slots} currentUserId={user.id} isFreelancer={false} />
      </section>
    </div>
  )
}
