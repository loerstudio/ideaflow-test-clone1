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
        className="flex cursor-pointer items-center gap-2 rounded-[9999px] px-4 py-1.5 text-sm font-semibold text-white transition-[background,box-shadow]"
        style={{
          background: 'linear-gradient(135deg, var(--accent), var(--accent-dark))',
          boxShadow: '0 0 16px var(--accent-glow)',
        }}
      >
        <Plus size={14} />
        Nuovo post
      </Link>
    </header>
  )
}
