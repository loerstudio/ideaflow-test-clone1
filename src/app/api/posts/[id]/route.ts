// src/app/api/posts/[id]/route.ts
//
// DELETE /api/posts/{id} — elimina un post. RLS `posts_freelancer_all` permette
// solo al freelancer del workspace. Cascade DELETE su post_versions + post_approvals.

import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { error } = await supabase.from('posts').delete().eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  revalidatePath('/calendar')
  revalidatePath('/dashboard')
  revalidatePath('/posts')
  return NextResponse.json({ ok: true })
}
