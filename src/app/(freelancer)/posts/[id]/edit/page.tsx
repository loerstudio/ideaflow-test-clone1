import { notFound, redirect } from 'next/navigation'
import { getPostWithMedia } from '@/lib/posts/queries'
import { getActiveWorkspace } from '@/lib/workspace/queries'
import PostEditor from '@/components/posts/PostEditor'

interface Props {
  params: Promise<{ id: string }>
}

export default async function EditPostPage({ params }: Props) {
  const { id } = await params
  const [post, workspace] = await Promise.all([getPostWithMedia(id), getActiveWorkspace()])

  if (!workspace) redirect('/clients')
  if (!post) notFound()

  return (
    <div>
      <div className="mb-8 animate-mount">
        <h1 className="font-display text-3xl font-bold tracking-tighter text-[var(--text-primary)]">
          Modifica post
        </h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">Workspace: {workspace.name}</p>
      </div>
      <div className="animate-mount" style={{ animationDelay: '60ms' }}>
        <PostEditor workspaceId={workspace.id} initialPost={post} />
      </div>
    </div>
  )
}
