// src/proxy.ts
//
// Next.js 16: `middleware.ts` rinominato `proxy.ts`. Stessa semantica.
// Vedi: https://nextjs.org/docs/app/api-reference/file-conventions/proxy
//
// Responsabilità:
//   1. Refresh sessione Supabase via cookie rotation
//   2. Redirect per ruolo (freelancer / client / unauth)
//
// IMPORTANTE: Server Actions (POST con header `next-action`) gestiscono da sole
// i propri redirect. Qui NON dobbiamo re-indirizzare sulle Action, altrimenti
// il client riceve "An unexpected response was received from the server".

import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { getRedirectPath } from '@/lib/auth/redirect'
import type { Role } from '@/lib/types'

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // Refresh sessione (rotazione cookie). Va fatto anche per Server Actions.
  const { data: { user } } = await supabase.auth.getUser()

  // Server Action: skip redirect logic. La Action gestisce da sola.
  const isServerAction =
    request.method === 'POST' && request.headers.has('next-action')
  if (isServerAction) {
    return supabaseResponse
  }

  let role: Role | null = null
  if (user) {
    const { data } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single()
    role = (data?.role as Role) ?? null
  }

  const redirect = getRedirectPath(
    !!user,
    role,
    request.nextUrl.pathname,
    request.nextUrl.search,
  )
  if (redirect) {
    return NextResponse.redirect(new URL(redirect, request.url))
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    // Escludi: static Next, assets, e TUTTE le route API.
    // Le API hanno propria auth via createClient() server — non servono
    // il cookie refresh del proxy. Cruciale: multipart body streaming
    // (es. /api/media/upload) non deve passare dal proxy altrimenti
    // request.formData() può fallire con "Body multipart non valido".
    '/((?!_next/static|_next/image|favicon.ico|api|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
