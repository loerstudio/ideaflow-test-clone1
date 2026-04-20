import { redirect } from 'next/navigation'
import { getActiveWorkspace } from '@/lib/workspace/queries'
import PostEditor from '@/components/posts/PostEditor'

export default async function NewPostPage() {
  const workspace = await getActiveWorkspace()
  if (!workspace) redirect('/clients')

  return (
    <div>
      <div className="mb-8 animate-mount">
        <h1 className="font-display text-3xl font-bold tracking-tighter text-[var(--text-primary)]">Nuovo post</h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">Workspace: {workspace.name}</p>
      </div>
      <div className="animate-mount" style={{ animationDelay: '60ms' }}>
        <PostEditor workspaceId={workspace.id} />
      </div>
    </div>
  )
}
