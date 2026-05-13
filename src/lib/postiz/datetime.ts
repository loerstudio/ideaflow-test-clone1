/**
 * Datetime helpers for the Postiz publish flow.
 *
 * `<input type="datetime-local">` returns a naive wall-clock string like
 * "2026-12-31T18:00" — the user means that time in Europe/Rome regardless
 * of what timezone their browser is in. Postiz expects UTC ISO 8601.
 *
 * Pure functions, safe for both server and client.
 */

const DEFAULT_TZ = 'Europe/Rome';

/**
 * Convert a naive "YYYY-MM-DDTHH:mm" string (user wall-clock in `tz`)
 * to a UTC ISO 8601 timestamp suitable for the Postiz `date` field.
 *
 * Works regardless of the JavaScript runtime's local timezone.
 */
export function naiveLocalToUtcIso(
  naive: string,
  tz: string = DEFAULT_TZ,
): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(naive);
  if (!match) {
    throw new Error(`Invalid datetime-local string: ${naive}`);
  }
  const [, ys, ms, ds, hs, mins] = match;
  const Y = Number(ys);
  const M = Number(ms);
  const D = Number(ds);
  const h = Number(hs);
  const m = Number(mins);

  // Step 1: build an instant pretending the wall-clock is UTC.
  const pretendUtc = Date.UTC(Y, M - 1, D, h, m);

  // Step 2: ask what wall-clock that instant shows in `tz`.
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const parts = formatter.formatToParts(new Date(pretendUtc));
  const get = (type: Intl.DateTimeFormatPartTypes): number =>
    Number(parts.find((p) => p.type === type)?.value ?? '0');

  // Some locales render hour=24 instead of 00 for midnight — normalize.
  const tzHour = get('hour') === 24 ? 0 : get('hour');

  const tzAsUtc = Date.UTC(
    get('year'),
    get('month') - 1,
    get('day'),
    tzHour,
    get('minute'),
    get('second'),
  );

  // Step 3: the offset of `tz` at that wall-clock, in ms.
  // For Europe/Rome winter: tzAsUtc - pretendUtc === +1h.
  // The real UTC instant we want = pretendUtc - offset.
  const offset = tzAsUtc - pretendUtc;
  return new Date(pretendUtc - offset).toISOString();
}

/** Returns the minimum value for an `<input type="datetime-local">` to
 *  block past values natively. Renders in the user's browser local tz —
 *  good enough for blocking obvious mistakes; the real check is on submit. */
export function nowDatetimeLocalMin(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}` +
    `T${pad(now.getHours())}:${pad(now.getMinutes())}`
  );
}
