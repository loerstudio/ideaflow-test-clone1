// src/app/(freelancer)/clients/page.tsx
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
      <h1 className="mb-8 text-2xl font-semibold text-[var(--text-primary)]">Clienti</h1>

      <section className="mb-8">
        <h2 className="mb-4 text-sm font-medium text-[var(--text-muted)]">
          Workspace ({workspaces.length})
        </h2>

        {workspaces.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">
            Nessun workspace. Creane uno qui sotto.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {workspaces.map((ws) => (
              <li
                key={ws.id}
                className={`flex items-center justify-between rounded-[8px] border p-4 ${
                  ws.id === activeWorkspace?.id
                    ? 'border-[var(--accent)] bg-[var(--accent-light)]'
                    : 'border-[var(--border)] bg-[var(--surface)]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Users size={16} className="text-[var(--text-muted)]" />
                  <span className="text-sm font-medium text-[var(--text-primary)]">
                    {ws.name}
                  </span>
                </div>
                {ws.id === activeWorkspace?.id ? (
                  <span className="text-xs font-medium text-[var(--accent)]">Attivo</span>
                ) : (
                  <form action={switchWorkspace.bind(null, ws.id)}>
                    <button
                      type="submit"
                      className="text-xs text-[var(--text-muted)] hover:text-[var(--accent)]"
                    >
                      Attiva
                    </button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6">
        <h2 className="mb-4 text-sm font-medium text-[var(--text-primary)]">
          Nuovo workspace
        </h2>
        <WorkspaceForm />
      </section>
    </div>
  )
}
