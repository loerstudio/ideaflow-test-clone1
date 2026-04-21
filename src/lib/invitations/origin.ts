// src/lib/invitations/origin.ts
import { headers } from 'next/headers'

/**
 * Localhost-ish hosts that never speak TLS in practice. For any of these
 * we must force `http://` regardless of what `x-forwarded-proto` says,
 * otherwise browsers reject the connection with ERR_SSL_PROTOCOL_ERROR.
 */
function isLocalHost(host: string): boolean {
  return (
    host.startsWith('localhost') ||
    host.startsWith('127.0.0.1') ||
    host.startsWith('0.0.0.0') ||
    host.endsWith('.local') ||
    host.endsWith('.localhost')
  )
}

/**
 * Build the canonical origin (`scheme://host`) for the current request.
 *
 * Priority:
 *   1. Request headers. They reflect the exact origin the user is browsing
 *      right now, so invite links copied from the freelancer's dev tab stay
 *      on `http://localhost:3000` instead of flipping to https.
 *   2. Env fallback. Only used when headers aren't reachable (background
 *      jobs, scripts). `NEXT_PUBLIC_APP_URL` first, then `VERCEL_URL`.
 *   3. Last-resort dev default.
 */
export async function getAppOrigin(): Promise<string> {
  try {
    const h = await headers()
    const host = h.get('host')
    if (host) {
      const proto = isLocalHost(host)
        ? 'http'
        : (h.get('x-forwarded-proto') ?? 'https')
      return `${proto}://${host}`
    }
  } catch {
    /* no request context — fall through to env */
  }

  const envOrigin =
    process.env.NEXT_PUBLIC_APP_URL ??
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null)
  if (envOrigin) return envOrigin.replace(/\/+$/, '')

  return 'http://localhost:3000'
}
