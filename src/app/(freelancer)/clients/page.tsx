import { Users } from 'lucide-react'
import { getWorkspaces, getActiveWorkspace } from '@/lib/workspace/queries'
import { switchWorkspace } from '@/lib/workspace/actions'
import WorkspaceForm from '@/components/workspace/WorkspaceForm'

export default async function ClientsPage() {
  const [workspaces, activeWorkspace] = await Promise.all([
    getWorkspaces(),
    getActiveWorkspace(),
  ])

  return (
    <div className="max-w-2xl">
      <h1 className="mb-8 text-2xl font-semibold tracking-tight text-[var(--text-primary)] animate-mount">
        Clienti
      </h1>

      <section className="mb-8">
        <h2 className="mb-4 text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
          Workspace ({workspaces.length})
        </h2>

        {workspaces.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">Nessun workspace. Creane uno qui sotto.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {workspaces.map((ws, i) => (
              <li
                key={ws.id}
                className="animate-mount flex items-center justify-between rounded-[12px] border p-4 transition-all"
                style={{
                  animationDelay: `${i * 40}ms`,
                  borderColor: ws.id === activeWorkspace?.id ? '#A855F7' : 'var(--border)',
                  background: ws.id === activeWorkspace?.id ? 'var(--accent-subtle)' : 'var(--surface)',
                  boxShadow: ws.id === activeWorkspace?.id ? '0 0 0 1px rgba(168,85,247,0.2)' : 'none',
                }}
              >
                <div className="flex items-center gap-3">
                  <Users size={16} className="text-[var(--text-muted)]" />
                  <span className="text-sm font-medium text-[var(--text-primary)]">{ws.name}</span>
                </div>
                {ws.id === activeWorkspace?.id ? (
                  <span className="text-xs font-semibold text-[var(--accent)]">Attivo</span>
                ) : (
                  <form action={switchWorkspace.bind(null, ws.id)}>
                    <button type="submit"
                      className="cursor-pointer text-xs text-[var(--text-muted)] transition-colors hover:text-[var(--accent)]">
                      Attiva
                    </button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section
        className="animate-mount rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-6"
        style={{ animationDelay: `${Math.min(workspaces.length, 8) * 40 + 40}ms`, boxShadow: '0 2px 12px rgba(0,0,0,0.3)' }}
      >
        <h2 className="mb-4 text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
          Nuovo workspace
        </h2>
        <WorkspaceForm />
      </section>
    </div>
  )
}
