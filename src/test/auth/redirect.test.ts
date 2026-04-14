import { describe, it, expect } from 'vitest'
import { getRedirectPath } from '@/lib/auth/redirect'

describe('getRedirectPath', () => {
  it('reindirizza utente non autenticato a /login', () => {
    expect(getRedirectPath(false, null, '/dashboard')).toBe('/login')
    expect(getRedirectPath(false, null, '/client/calendar')).toBe('/login')
  })

  it('permette utente non autenticato su /login e /register', () => {
    expect(getRedirectPath(false, null, '/login')).toBeNull()
    expect(getRedirectPath(false, null, '/register')).toBeNull()
  })

  it('reindirizza freelancer autenticato da auth routes a /dashboard', () => {
    expect(getRedirectPath(true, 'freelancer', '/login')).toBe('/dashboard')
    expect(getRedirectPath(true, 'freelancer', '/register')).toBe('/dashboard')
  })

  it('reindirizza client autenticato da auth routes a /client/calendar', () => {
    expect(getRedirectPath(true, 'client', '/login')).toBe('/client/calendar')
    expect(getRedirectPath(true, 'client', '/register')).toBe('/client/calendar')
  })

  it('reindirizza client da route freelancer a /client/calendar', () => {
    expect(getRedirectPath(true, 'client', '/dashboard')).toBe('/client/calendar')
    expect(getRedirectPath(true, 'client', '/clients')).toBe('/client/calendar')
  })

  it('reindirizza freelancer da route client a /dashboard', () => {
    expect(getRedirectPath(true, 'freelancer', '/client/calendar')).toBe('/dashboard')
  })

  it('permette freelancer su route freelancer', () => {
    expect(getRedirectPath(true, 'freelancer', '/dashboard')).toBeNull()
    expect(getRedirectPath(true, 'freelancer', '/clients')).toBeNull()
  })

  it('permette client su route client', () => {
    expect(getRedirectPath(true, 'client', '/client/calendar')).toBeNull()
    expect(getRedirectPath(true, 'client', '/client/posts/123')).toBeNull()
  })
})
