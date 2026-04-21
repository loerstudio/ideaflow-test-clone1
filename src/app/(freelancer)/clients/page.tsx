// src/app/(freelancer)/clients/page.tsx
import { Users } from 'lucide-react'
import { getWorkspaces, getWorkspaceMembers } from '@/lib/workspace/queries'
import { listPendingInvitations } from '@/lib/invitations/queries'
import { switchWorkspace, removeClient } from '@/lib/workspace/actions'
import WorkspaceForm from '@/components/workspace/WorkspaceForm'
import AssignClientForm from '@/components/workspace/AssignClientForm'
import InvitationForm from '@/components/workspace/InvitationForm'
import PendingInvitationItem from '@/components/workspace/PendingInvitationItem'

export default async function ClientsPage() {
  const workspaces = await getWorkspaces()

  const workspacesWithMembers = await Promise.all(
    workspaces.map(async (ws) => ({
      ...ws,
      members: await getWorkspaceMembers(ws.id),
      invitations: await listPendingInvitations(ws.id),
    })),
  )

  return (
    <div className="max-w-2xl">
      <h1 className="mb-8 font-display text-3xl font-bold tracking-tighter text-[var(--text-primary)] animate-mount">
        Clienti
      </h1>

      <section className="mb-8">
        <h2 className="mb-4 text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
          Workspace ({workspaces.length})
        </h2>

        {workspacesWithMembers.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">
            Nessun workspace. Creane uno qui sotto.
          </p>
        ) : (
          <ul className="flex flex-col gap-4">
            {workspacesWithMembers.map((ws, i) => (
              <li
                key={ws.id}
                className="animate-mount rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4"
                style={{ animationDelay: `${i * 40}ms` }}
              >
                {/* Header workspace */}
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users size={16} className="text-[var(--text-muted)]" />
                    <span className="text-sm font-medium text-[var(--text-primary)]">
                      {ws.name}
                    </span>
                  </div>
                  <form action={switchWorkspace.bind(null, ws.id)}>
                    <button
                      type="submit"
                      className="cursor-pointer text-xs text-[var(--text-muted)] transition-colors hover:text-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-[4px] px-1"
                    >
                      Attiva
                    </button>
                  </form>
                </div>

                {/* Clienti già associati */}
                {ws.members.length > 0 ? (
                  <div className="mb-3 flex flex-col gap-1">
                    {ws.members.map((member) => (
                      <div
                        key={member.id}
                        className="flex items-center justify-between rounded-[8px] bg-[var(--surface-2)] px-3 py-2"
                      >
                        <span className="text-xs text-[var(--text-primary)]">
                          {member.email}
                        </span>
                        <form action={removeClient.bind(null, ws.id, member.id)}>
                          <button
                            type="submit"
                            aria-label={`Rimuovi ${member.email} da ${ws.name}`}
                            className="cursor-pointer text-[10px] text-[var(--text-muted)] transition-colors hover:text-red-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 rounded-[4px] px-1"
                          >
                            Rimuovi
                          </button>
                        </form>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mb-3 text-xs text-[var(--text-muted)]">
                    Nessun cliente assegnato
                  </p>
                )}

                {/* Inviti pendenti */}
                {ws.invitations.length > 0 && (
                  <div className="mb-3">
                    <p className="mb-1.5 text-[10px] font-medium uppercase tracking-wide text-[var(--text-muted)]">
                      Inviti in attesa ({ws.invitations.length})
                    </p>
                    <div className="flex flex-col gap-1">
                      {ws.invitations.map((inv) => (
                        <PendingInvitationItem key={inv.id} invitation={inv} />
                      ))}
                    </div>
                  </div>
                )}

                {/* Genera nuovo invito */}
                <div className="mb-3">
                  <InvitationForm workspaceId={ws.id} />
                </div>

                {/* Fallback: associa cliente già registrato tramite email */}
                <details className="mt-2">
                  <summary className="cursor-pointer text-[10px] uppercase tracking-wide text-[var(--text-muted)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-[4px]">
                    Associa un cliente già registrato tramite email
                  </summary>
                  <div className="mt-2">
                    <AssignClientForm workspaceId={ws.id} />
                  </div>
                </details>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section
        className="animate-mount rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-6"
        style={{
          animationDelay: `${Math.min(workspacesWithMembers.length, 8) * 40 + 40}ms`,
          boxShadow: '0 2px 12px rgba(0,0,0,0.3)',
        }}
      >
        <h2 className="mb-4 text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
          Nuovo workspace
        </h2>
        <WorkspaceForm />
      </section>
    </div>
  )
}
