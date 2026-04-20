// src/components/ui/Toast.tsx
//
// Toast system globale. Provider + hook + container.
// Montato una volta nel RootLayout. Zero dipendenze esterne.
//
// Uso:
//   const { toast } = useToast()
//   toast.success('Salvato!')
//   toast.error('Errore', { description: 'Riprova tra poco' })

'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'

type ToastKind = 'success' | 'error' | 'info'

interface ToastItem {
  id: string
  kind: ToastKind
  title: string
  description?: string
  /** ms before auto-dismiss. Default 4000. 0 = no auto-dismiss. */
  duration?: number
}

interface ToastOptions {
  description?: string
  duration?: number
}

interface ToastApi {
  success: (title: string, opts?: ToastOptions) => void
  error:   (title: string, opts?: ToastOptions) => void
  info:    (title: string, opts?: ToastOptions) => void
  dismiss: (id: string) => void
}

const ToastContext = createContext<ToastApi | null>(null)

function makeId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])

  const dismiss = useCallback((id: string) => {
    setItems((curr) => curr.filter((t) => t.id !== id))
  }, [])

  const push = useCallback((kind: ToastKind, title: string, opts?: ToastOptions) => {
    const item: ToastItem = {
      id: makeId(),
      kind,
      title,
      description: opts?.description,
      duration: opts?.duration ?? 4000,
    }
    setItems((curr) => [...curr, item])
  }, [])

  const api = useMemo<ToastApi>(
    () => ({
      success: (t, o) => push('success', t, o),
      error:   (t, o) => push('error', t, o),
      info:    (t, o) => push('info', t, o),
      dismiss,
    }),
    [push, dismiss],
  )

  return (
    <ToastContext.Provider value={api}>
      {children}
      <ToastContainer items={items} onDismiss={dismiss} />
    </ToastContext.Provider>
  )
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext)
  if (!ctx) {
    throw new Error('useToast deve essere usato dentro <ToastProvider>')
  }
  return ctx
}

// ─── Container + singolo toast ───────────────────────────────────────────────

function ToastContainer({
  items,
  onDismiss,
}: {
  items: ToastItem[]
  onDismiss: (id: string) => void
}) {
  if (items.length === 0) return null
  return (
    <div
      role="region"
      aria-label="Notifiche"
      className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-[360px] max-w-[calc(100vw-2rem)] flex-col gap-2"
    >
      {items.map((t) => (
        <ToastCard key={t.id} item={t} onDismiss={() => onDismiss(t.id)} />
      ))}
    </div>
  )
}

const KIND_CONFIG: Record<ToastKind, { icon: typeof CheckCircle2; color: string; bg: string }> = {
  success: { icon: CheckCircle2, color: '#10B981', bg: 'rgba(16,185,129,0.12)' },
  error:   { icon: AlertCircle,  color: '#EF4444', bg: 'rgba(239,68,68,0.12)' },
  info:    { icon: Info,         color: '#A855F7', bg: 'rgba(168,85,247,0.14)' },
}

function ToastCard({ item, onDismiss }: { item: ToastItem; onDismiss: () => void }) {
  const cfg = KIND_CONFIG[item.kind]
  const Icon = cfg.icon

  useEffect(() => {
    if (item.duration && item.duration > 0) {
      const t = setTimeout(onDismiss, item.duration)
      return () => clearTimeout(t)
    }
  }, [item.duration, onDismiss])

  return (
    <div
      role={item.kind === 'error' ? 'alert' : 'status'}
      className="pointer-events-auto animate-mount flex items-start gap-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-3 backdrop-blur-xl"
      style={{ boxShadow: 'var(--shadow-elevation)' }}
    >
      <div
        className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px]"
        style={{ background: cfg.bg, color: cfg.color }}
      >
        <Icon size={14} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-[var(--text-primary)]">{item.title}</p>
        {item.description && (
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">{item.description}</p>
        )}
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Chiudi notifica"
        className="shrink-0 cursor-pointer rounded-[6px] p-1 text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]"
      >
        <X size={13} />
      </button>
    </div>
  )
}
