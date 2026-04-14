// src/app/(freelancer)/posts/new/page.tsx
import { redirect } from 'next/navigation'
import { getActiveWorkspace } from '@/lib/workspace/queries'
import PostEditor from '@/components/posts/PostEditor'

export default async function NewPostPage() {
  const workspace = await getActiveWorkspace()

  if (!workspace) {
    redirect('/clients')
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-[var(--text-primary)]">Nuovo post</h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Workspace: {workspace.name}
        </p>
      </div>
      <PostEditor workspaceId={workspace.id} />
    </div>
  )
}
