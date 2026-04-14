// src/lib/auth/redirect.ts
import type { Role } from '../types'

export function getRedirectPath(
  isAuthenticated: boolean,
  role: Role | null,
  pathname: string
): string | null {
  const isAuthRoute = pathname === '/login' || pathname === '/register'
  const isClientRoute = pathname === '/client' || pathname.startsWith('/client/')
  const isFreelancerRoute = !isAuthRoute && !isClientRoute && pathname !== '/'

  if (!isAuthenticated && !isAuthRoute) return '/login'
  if (isAuthenticated && isAuthRoute) {
    return role === 'client' ? '/client/calendar' : '/dashboard'
  }
  if (isAuthenticated && isClientRoute && role !== 'client') return '/dashboard'
  if (isAuthenticated && isFreelancerRoute && role === 'client') return '/client/calendar'
  return null
}
