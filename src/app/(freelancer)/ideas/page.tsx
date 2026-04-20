// src/app/(freelancer)/ideas/page.tsx
import { getIdeas } from '@/lib/ideas/queries'
import IdeaCard from '@/components/ideas/IdeaCard'
import type { VideoIdea } from '@/lib/types'

export default async function IdeasPage() {
  const ideas = await getIdeas()

  const grouped = ideas.reduce<Record<string, VideoIdea[]>>((acc, idea) => {
    if (!acc[idea.workspace_id]) acc[idea.workspace_id] = []
    acc[idea.workspace_id].push(idea)
    return acc
  }, {})

  const workspaceIds = Object.keys(grouped)

  return (
    <div className="max-w-2xl">
      <h1 className="mb-2 font-display text-3xl font-bold tracking-tighter text-[var(--text-primary)] animate-mount">
        Idee
      </h1>
      <p className="mb-8 text-sm text-[var(--text-muted)] animate-mount" style={{ animationDelay: '40ms' }}>
        Proposte di video dai tuoi clienti.
      </p>

      {workspaceIds.length === 0 ? (
        <p className="text-sm text-[var(--text-muted)]">
          Nessuna idea ricevuta. Associa un cliente a un workspace per iniziare.
        </p>
      ) : (
        <div className="flex flex-col gap-8">
          {workspaceIds.map((wsId, wi) => (
            <section key={wsId} className="animate-mount" style={{ animationDelay: `${wi * 60}ms` }}>
              <h2 className="mb-3 text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">
                Workspace: {wsId.slice(0, 8)}…
              </h2>
              <div className="flex flex-col gap-3">
                {grouped[wsId].map((idea, ii) => (
                  <div key={idea.id} className="animate-mount" style={{ animationDelay: `${wi * 60 + ii * 40}ms` }}>
                    <IdeaCard idea={idea} viewerRole="freelancer" canDelete />
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
