// src/app/(freelancer)/layout.tsx
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export default async function FreelancerLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('users')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'freelancer') redirect('/client/calendar')

  return (
    <div className="flex min-h-screen bg-[var(--background)]">
      {/* Sidebar — implementata in Piano 2 */}
      <main className="flex-1 p-8">{children}</main>
    </div>
  )
}
