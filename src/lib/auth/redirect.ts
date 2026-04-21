// src/lib/auth/redirect.ts
import type { Role } from '../types'

export function getRedirectPath(
  isAuthenticated: boolean,
  role: Role | null,
  pathname: string,
  search: string = ''
): string | null {
  const isAuthRoute = pathname === '/login' || pathname === '/register'
  const isClientRoute = pathname === '/client' || pathname.startsWith('/client/')
  const isFreelancerRoute = !isAuthRoute && !isClientRoute && pathname !== '/'

  // `/register?invite=<token>` must be reachable even by already-authenticated
  // users. The page itself shows a clear "you're already signed in as X — log
  // out to accept this invite" prompt instead of silently bouncing them back
  // to their dashboard and dropping the token.
  const hasInvite = /(^|[?&])invite=/.test(search)
  const isInvitationEntry = pathname === '/register' && hasInvite

  if (!isAuthenticated && !isAuthRoute) return '/login'
  if (isAuthenticated && isAuthRoute && !isInvitationEntry) {
    return role === 'client' ? '/client/calendar' : '/dashboard'
  }
  if (isAuthenticated && isClientRoute && role !== 'client') return '/dashboard'
  if (
    isAuthenticated &&
    isFreelancerRoute &&
    role === 'client' &&
    !isInvitationEntry
  ) {
    return '/client/calendar'
  }
  return null
}
