// src/app/client/ideas/page.tsx
import { getClientWorkspace } from '@/lib/workspace/queries'
import { getClientIdeas } from '@/lib/ideas/queries'
import IdeaForm from '@/components/ideas/IdeaForm'
import type { IdeaStatus } from '@/lib/types'

const STATUS_LABEL: Record<IdeaStatus, string> = {
  pending: 'In attesa',
  approved: 'Approvata',
  rejected: 'Rifiutata',
}

const STATUS_STYLE: Record<IdeaStatus, string> = {
  pending: 'bg-yellow-500/20 text-yellow-400',
  approved: 'bg-green-500/20 text-green-400',
  rejected: 'bg-red-500/20 text-red-400',
}

export default async function ClientIdeasPage() {
  const workspace = await getClientWorkspace()

  if (!workspace) {
    return (
      <div>
        <h1 className="text-2xl font-semibold text-[var(--text-primary)]">Idee</h1>
        <p className="mt-4 text-sm text-[var(--text-muted)]">
          Non sei ancora associato a un workspace. Contatta il tuo freelancer.
        </p>
      </div>
    )
  }

  const ideas = await getClientIdeas(workspace.id)

  return (
    <div className="max-w-2xl">
      <h1 className="mb-2 text-2xl font-semibold tracking-tight text-[var(--text-primary)] animate-mount">
        Idee
      </h1>
      <p className="mb-8 text-sm text-[var(--text-muted)] animate-mount" style={{ animationDelay: '40ms' }}>
        Proponi idee per nuovi video al tuo freelancer.
      </p>

      <section
        className="animate-mount mb-8 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-6"
        style={{ animationDelay: '80ms', boxShadow: '0 2px 12px rgba(0,0,0,0.3)' }}
      >
        <h2 className="mb-4 text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
          Nuova proposta
        </h2>
        <IdeaForm workspaceId={workspace.id} />
      </section>

      <section>
        <h2 className="mb-3 text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
          Le tue proposte ({ideas.length})
        </h2>

        {ideas.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">Nessuna proposta ancora. Usa il form sopra!</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {ideas.map((idea, i) => (
              <li
                key={idea.id}
                className="animate-mount rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4"
                style={{ animationDelay: `${i * 40 + 120}ms` }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[var(--text-primary)]">{idea.title}</p>
                    {idea.platform && (
                      <p className="text-xs capitalize text-[var(--text-muted)]">{idea.platform}</p>
                    )}
                    <p className="mt-1 text-xs text-[var(--text-muted)]">{idea.description}</p>
                    {idea.freelancer_note && (
                      <p className="mt-2 rounded-[8px] bg-[var(--surface-2)] px-2 py-1 text-xs text-[var(--text-muted)]">
                        Nota freelancer: {idea.freelancer_note}
                      </p>
                    )}
                  </div>
                  <span className={`shrink-0 rounded-[9999px] px-2 py-0.5 text-[10px] font-semibold ${STATUS_STYLE[idea.status]}`}>
                    {STATUS_LABEL[idea.status]}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
