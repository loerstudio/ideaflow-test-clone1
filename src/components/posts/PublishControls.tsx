'use client';

/**
 * PublishControls — publish-to-Postiz UI for a single approved post.
 *
 * Two primary actions:
 *   1) "Pubblica ora"  → alertdialog confirm → POST /publish mode='now'
 *   2) "Schedula"      → inline form with datetime-local → mode='schedule'
 *
 * Design validated by accessibility-lead (D1-D8). Key constraints applied:
 *   - alertdialog with portal, focus trap, Escape closes, focus initial on Cancel
 *   - aria-disabled + aria-busy on the active button (not native `disabled`)
 *   - focus-visible ring on every interactive element
 *   - inline schedule form with aria-expanded + aria-controls, no aria-live
 *   - persistent inline error for "now" failures (toast alone is insufficient)
 *   - account handle named explicitly in the confirm dialog body
 *   - "Pubblica ora" sized larger to signal consequence
 */

import { useCallback, useEffect, useId, useRef, useState, useTransition } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { Calendar, Send, X } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { naiveLocalToUtcIso, nowDatetimeLocalMin } from '@/lib/postiz/datetime';

export interface SocialAccountLite {
  id: string;
  /** Postiz "name" — human label, e.g. "Magic_Trillo.PH" */
  label: string;
  /** Postiz "profile" — handle, e.g. "magic_trillo.ph" */
  profile: string | null;
  platform: string; // e.g. "instagram-standalone"
}

interface Props {
  postId: string;
  /** The post_version we'll publish (caller resolves: e.g. first instagram version). */
  versionId: string;
  /** Pre-resolved target social account for that platform. */
  account: SocialAccountLite;
}

type Mode = 'now' | 'schedule';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/* -------------------------------------------------------------------------
 * Focus trap helper — module-level to avoid recreating per render.
 * ----------------------------------------------------------------------- */
function trapFocus(container: HTMLElement, e: KeyboardEvent) {
  if (e.key !== 'Tab') return;
  const focusable = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE));
  if (focusable.length === 0) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
}

/* -------------------------------------------------------------------------
 * Confirm dialog — module-level component (avoid inline definition).
 * ----------------------------------------------------------------------- */
interface ConfirmDialogProps {
  open: boolean;
  pending: boolean;
  accountHandle: string;
  onCancel: () => void;
  onConfirm: () => void;
}

function ConfirmPublishDialog({
  open,
  pending,
  accountHandle,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  const titleId = useId();
  const descId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelBtnRef = useRef<HTMLButtonElement>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    // Save and restore focus around the dialog lifetime.
    previouslyFocusedRef.current = document.activeElement as HTMLElement | null;
    // Focus on the Cancel button (D1 guidance — prevent Enter-confirm).
    const focusTimer = window.setTimeout(() => cancelBtnRef.current?.focus(), 0);

    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
        return;
      }
      if (dialogRef.current) trapFocus(dialogRef.current, e);
    }
    document.addEventListener('keydown', onKey);

    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', onKey);
      // Guard against trigger being unmounted (e.g., after router.refresh()).
      const prev = previouslyFocusedRef.current;
      if (prev && prev.isConnected) prev.focus();
    };
  }, [open, onCancel]);

  if (!open) return null;
  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.55)' }}
      // Click on backdrop = cancel
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        className="w-full max-w-md rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl"
      >
        <h2
          id={titleId}
          className="font-display text-lg font-bold tracking-tight text-[var(--text-primary)]"
        >
          Pubblicare adesso?
        </h2>
        <p id={descId} className="mt-2 text-sm text-[var(--text-primary)]">
          Il post verrà pubblicato immediatamente sull&apos;account{' '}
          <strong className="font-mono">@{accountHandle}</strong>. Sarà visibile
          su Instagram entro pochi secondi e non potrà essere ritirato dall&apos;app.
        </p>
        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            ref={cancelBtnRef}
            type="button"
            onClick={onCancel}
            className="cursor-pointer rounded-[9999px] border border-[var(--border)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)] focus-visible:ring-[var(--accent)]"
          >
            Annulla
          </button>
          <button
            type="button"
            onClick={onConfirm}
            aria-disabled={pending}
            aria-busy={pending}
            onMouseDown={(e) => {
              if (pending) e.preventDefault();
            }}
            className="cursor-pointer rounded-[9999px] px-4 py-2 text-sm font-semibold text-white transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)] focus-visible:ring-[var(--accent)]"
            style={{
              background: 'linear-gradient(135deg, #10B981, #059669)',
              opacity: pending ? 0.7 : 1,
            }}
          >
            Sì, pubblica
            <span className="sr-only">{pending ? ' — in corso' : ''}</span>
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/* -------------------------------------------------------------------------
 * Main controls
 * ----------------------------------------------------------------------- */
export default function PublishControls({ postId, versionId, account }: Props) {
  const router = useRouter();
  const toast = useToast();
  const [pending, startTransition] = useTransition();

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduleAt, setScheduleAt] = useState('');
  const [inlineError, setInlineError] = useState<string | null>(null);

  const scheduleFormId = useId();
  const scheduleHeadingId = useId();
  const datetimeId = useId();
  const datetimeHelpId = useId();
  const scheduleInputRef = useRef<HTMLInputElement>(null);

  // Memoized cancel handler — referential stability needed so the dialog's
  // keydown effect doesn't tear down + reattach (and refocus the trigger)
  // on every parent render.
  const handleConfirmCancel = useCallback(() => {
    if (pending) return;
    setConfirmOpen(false);
  }, [pending]);

  const handle = account.profile ?? account.label;
  const minDatetime = nowDatetimeLocalMin();

  // Move focus to the schedule input when the form opens.
  useEffect(() => {
    if (scheduleOpen) {
      const t = window.setTimeout(() => scheduleInputRef.current?.focus(), 0);
      return () => window.clearTimeout(t);
    }
  }, [scheduleOpen]);

  // Escape on the inline schedule form collapses it. Skip when the confirm
  // dialog is open — it owns Escape in that case.
  useEffect(() => {
    if (!scheduleOpen || confirmOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        setScheduleOpen(false);
      }
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [scheduleOpen, confirmOpen]);

  const callPublish = useCallback(
    async (mode: Mode, scheduledAt?: string) => {
      setInlineError(null);
      const res = await fetch(`/api/posts/${postId}/publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ versionId, mode, scheduledAt }),
      });
      let payload: { ok?: boolean; error?: string; status?: number } = {};
      try {
        payload = (await res.json()) as typeof payload;
      } catch {
        /* non-JSON error body */
      }
      if (!res.ok || payload.ok === false) {
        if (res.status === 429) {
          throw new Error('Limite Postiz raggiunto, riprova fra qualche minuto.');
        }
        throw new Error(payload.error ?? `Errore HTTP ${res.status}`);
      }
    },
    [postId, versionId],
  );

  function onPublishNowConfirm() {
    if (pending) return; // keyboard double-fire guard (Enter/Space)
    startTransition(async () => {
      try {
        await callPublish('now');
        setConfirmOpen(false);
        toast.success(`Post pubblicato su @${handle}`);
        router.refresh();
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Errore sconosciuto';
        setInlineError(msg);
        setConfirmOpen(false);
        toast.error('Pubblicazione fallita', { description: msg });
        // role="alert" on the inline error announces — don't move focus too
        // (would double-announce on NVDA/JAWS).
      }
    });
  }

  function onScheduleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return; // keyboard double-fire guard
    if (!scheduleAt) return;
    const now = Date.now();
    const tEnteredMs = Date.parse(scheduleAt + ':00');
    if (!Number.isFinite(tEnteredMs) || tEnteredMs <= now + 30_000) {
      setInlineError('La data deve essere almeno fra 1 minuto.');
      return;
    }
    let isoUtc: string;
    try {
      isoUtc = naiveLocalToUtcIso(scheduleAt);
    } catch (err) {
      setInlineError(err instanceof Error ? err.message : 'Data non valida');
      return;
    }

    startTransition(async () => {
      try {
        await callPublish('schedule', isoUtc);
        setScheduleOpen(false);
        setScheduleAt('');
        toast.success(`Post programmato su @${handle}`);
        router.refresh();
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Errore sconosciuto';
        setInlineError(msg);
        toast.error('Programmazione fallita', { description: msg });
      }
    });
  }

  return (
    <div className="flex flex-col items-stretch gap-2 sm:items-end">
      <div className="flex items-center gap-2">
        {/* Pubblica ora — primary, larger (D5) */}
        <button
          type="button"
          onClick={() => {
            setInlineError(null);
            setConfirmOpen(true);
          }}
          aria-disabled={pending}
          aria-busy={pending && confirmOpen}
          onMouseDown={(e) => {
            if (pending) e.preventDefault();
          }}
          className="flex cursor-pointer items-center gap-1.5 rounded-[9999px] px-4 py-2.5 text-sm font-semibold text-white transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--background)] focus-visible:ring-[var(--accent)]"
          style={{
            background: 'linear-gradient(135deg, #10B981, #059669)',
            boxShadow: '0 4px 14px rgba(16,185,129,0.35)',
            opacity: pending ? 0.7 : 1,
          }}
        >
          <Send size={14} aria-hidden="true" />
          Pubblica ora
        </button>

        {/* Schedula trigger — secondary, row-sized */}
        <button
          type="button"
          onClick={() => {
            setInlineError(null);
            setScheduleOpen((v) => !v);
          }}
          aria-expanded={scheduleOpen}
          aria-controls={scheduleFormId}
          aria-disabled={pending}
          onMouseDown={(e) => {
            if (pending) e.preventDefault();
          }}
          className="flex cursor-pointer items-center gap-1.5 rounded-[9999px] border border-[var(--border)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--background)] focus-visible:ring-[var(--accent)]"
        >
          <Calendar size={12} aria-hidden="true" />
          Schedula
        </button>
      </div>

      {/* Inline schedule form (D2) */}
      {scheduleOpen && (
        <section
          id={scheduleFormId}
          aria-labelledby={scheduleHeadingId}
          className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4"
        >
          <h3 id={scheduleHeadingId} className="sr-only">
            Pianifica pubblicazione
          </h3>
          <form onSubmit={onScheduleSubmit} className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <label
                htmlFor={datetimeId}
                className="text-xs font-medium text-[var(--text-primary)]"
              >
                Data e ora di pubblicazione
              </label>
              <input
                ref={scheduleInputRef}
                id={datetimeId}
                type="datetime-local"
                required
                min={minDatetime}
                value={scheduleAt}
                onChange={(e) => setScheduleAt(e.target.value)}
                aria-describedby={datetimeHelpId}
                className="rounded-[8px] border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              />
              <p
                id={datetimeHelpId}
                className="text-[11px] text-[var(--text-muted)]"
              >
                Fuso orario Europa/Roma. Il post andrà online all&apos;orario scelto su @
                {handle}.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setScheduleOpen(false);
                  setScheduleAt('');
                  setInlineError(null);
                }}
                className="cursor-pointer rounded-[9999px] border border-[var(--border)] px-3 py-1.5 text-xs font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)] focus-visible:ring-[var(--accent)]"
              >
                Annulla
              </button>
              <button
                type="submit"
                aria-disabled={pending || !scheduleAt}
                aria-busy={pending}
                onMouseDown={(e) => {
                  if (pending) e.preventDefault();
                }}
                className="cursor-pointer rounded-[9999px] px-4 py-1.5 text-xs font-semibold text-white transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)] focus-visible:ring-[var(--accent)]"
                style={{
                  background: 'var(--gradient-accent)',
                  opacity: pending || !scheduleAt ? 0.6 : 1,
                }}
              >
                Conferma
                <span className="sr-only">
                  {pending ? ' — in corso' : ''}
                </span>
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Persistent inline error (D8). role="alert" handles the announcement —
          we don't move focus here (avoids double-announce on NVDA/JAWS). */}
      {inlineError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-[8px] border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-300"
        >
          <span className="flex-1">{inlineError}</span>
          <button
            type="button"
            onClick={() => setInlineError(null)}
            aria-label="Chiudi messaggio di errore"
            className="flex shrink-0 cursor-pointer items-center justify-center rounded-[9999px] p-1.5 text-red-700 transition-colors hover:bg-red-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 min-w-[24px] min-h-[24px] dark:text-red-300 dark:hover:text-red-200"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      )}

      <ConfirmPublishDialog
        open={confirmOpen}
        pending={pending}
        accountHandle={handle}
        onCancel={handleConfirmCancel}
        onConfirm={onPublishNowConfirm}
      />
    </div>
  );
}
