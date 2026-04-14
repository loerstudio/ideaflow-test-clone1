// src/components/layout/TopBar.tsx
import Link from 'next/link'
import { Plus } from 'lucide-react'
import WorkspaceSwitcher from './WorkspaceSwitcher'
import { getWorkspaces, getActiveWorkspace } from '@/lib/workspace/queries'

export default async function TopBar() {
  const [workspaces, activeWorkspace] = await Promise.all([
    getWorkspaces(),
    getActiveWorkspace(),
  ])

  return (
    <header className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-6 py-3">
      <WorkspaceSwitcher workspaces={workspaces} activeWorkspace={activeWorkspace} />
      <Link
        href="/posts/new"
        className="flex items-center gap-2 rounded-[9999px] bg-[var(--accent)] px-4 py-1.5 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
      >
        <Plus size={14} />
        Nuovo post
      </Link>
    </header>
  )
}
