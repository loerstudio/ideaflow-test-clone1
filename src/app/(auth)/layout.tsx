export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--background)] px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-[10px]"
               style={{ background: 'linear-gradient(135deg, #A855F7, #6D28D9)' }}>
            <span className="text-lg font-bold text-white">I</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">IdeaFlow</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">Social media management</p>
        </div>
        <div className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-6"
             style={{ boxShadow: '0 8px 32px rgba(0,0,0,0.4)' }}>
          {children}
        </div>
      </div>
    </div>
  )
}
