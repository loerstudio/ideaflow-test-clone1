// src/app/client/ideas/page.tsx
import { getClientWorkspace } from '@/lib/workspace/queries'
import { getClientIdeas } from '@/lib/ideas/queries'
import IdeaForm from '@/components/ideas/IdeaForm'
import IdeaCard from '@/components/ideas/IdeaCard'

export default async function ClientIdeasPage() {
  const workspace = await getClientWorkspace()

  if (!workspace) {
    return (
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tighter text-[var(--text-primary)]">Idee</h1>
        <p className="mt-4 text-sm text-[var(--text-muted)]">
          Non sei ancora associato a un workspace. Contatta il tuo freelancer.
        </p>
      </div>
    )
  }

  const ideas = await getClientIdeas(workspace.id)

  return (
    <div className="max-w-2xl">
      <h1 className="mb-2 font-display text-3xl font-bold tracking-tighter text-[var(--text-primary)] animate-mount">
        Idee
      </h1>
      <p className="mb-8 text-sm text-[var(--text-muted)] animate-mount" style={{ animationDelay: '40ms' }}>
        Proponi idee per nuovi video al tuo freelancer.
      </p>

      <section
        className="animate-mount mb-8 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-6"
        style={{ animationDelay: '80ms', boxShadow: 'var(--shadow-card)' }}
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
          <div className="flex flex-col gap-3">
            {ideas.map((idea, i) => (
              <div
                key={idea.id}
                className="animate-mount"
                style={{ animationDelay: `${i * 40 + 120}ms` }}
              >
                <IdeaCard idea={idea} viewerRole="client" canDelete />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
