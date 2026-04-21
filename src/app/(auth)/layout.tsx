// src/app/(auth)/layout.tsx
//
// Hero auth più ricco: split-screen su md+, gradient orb animato, claim editoriale.
// Mobile: solo card centrata.

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-[100dvh] grid-cols-1 lg:grid-cols-2">
      {/* Pannello sinistro — claim editoriale (visibile solo lg+) */}
      <section
        aria-label="Presentazione IdeaFlow"
        className="relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-between lg:p-12"
      >
        {/* Orb gradient */}
        <div
          aria-hidden
          className="absolute -left-32 top-1/4 h-[480px] w-[480px] rounded-full blur-3xl animate-float"
          style={{
            background: 'radial-gradient(circle at center, rgba(168,85,247,0.45), transparent 70%)',
          }}
        />
        <div
          aria-hidden
          className="absolute -bottom-32 right-0 h-[360px] w-[360px] rounded-full blur-3xl animate-float"
          style={{
            background: 'radial-gradient(circle at center, rgba(109,40,217,0.35), transparent 70%)',
            animationDelay: '1s',
          }}
        />

        {/* Logo top */}
        <div className="flex items-center gap-3 animate-mount">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-[10px] shadow-lg"
            style={{ background: 'var(--gradient-accent)', boxShadow: 'var(--shadow-glow)' }}
          >
            <span className="text-lg font-bold text-white">I</span>
          </div>
          <span className="font-display text-xl font-semibold tracking-tight text-[var(--text-primary)]">
            IdeaFlow
          </span>
        </div>

        {/* Claim centrale */}
        <div className="max-w-md animate-mount" style={{ animationDelay: '120ms' }}>
          <h2 className="font-display text-5xl font-bold leading-[1.05] tracking-tighter text-[var(--text-primary)]">
            Pianifica.
            <br />
            <span className="text-gradient">Approva.</span>
            <br />
            Pubblica.
          </h2>
          <p className="mt-6 text-base leading-relaxed text-[var(--text-muted)]">
            La piattaforma per Social Media Manager che lavorano con più clienti.
            Calendario condiviso, approvazioni in un click, media gestiti in cloud.
          </p>
        </div>

        {/* Footer credit */}
        <p className="font-mono text-xs text-[var(--text-muted)] animate-mount" style={{ animationDelay: '240ms' }}>
          v1 · costruito con Next.js + Supabase
        </p>
      </section>

      {/* Pannello destro — form */}
      <main id="main" className="flex items-center justify-center px-4 py-12 lg:px-12">
        <div className="w-full max-w-sm animate-mount">
          {/* Logo mobile */}
          <div className="mb-8 text-center lg:hidden">
            <div
              className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-[10px]"
              style={{ background: 'var(--gradient-accent)', boxShadow: 'var(--shadow-glow)' }}
            >
              <span className="text-lg font-bold text-white">I</span>
            </div>
            <p className="font-display text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
              IdeaFlow
            </p>
            <p className="mt-1 text-sm text-[var(--text-muted)]">Social media management</p>
          </div>

          {/* Card form */}
          <div
            className="rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-6 backdrop-blur-sm"
            style={{ boxShadow: 'var(--shadow-elevation)' }}
          >
            {children}
          </div>
        </div>
      </main>
    </div>
  )
}
