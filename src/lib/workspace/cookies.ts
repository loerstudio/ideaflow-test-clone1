// src/lib/workspace/cookies.ts
import { cookies } from 'next/headers'

const KEY = 'active_workspace'

export async function getActiveWorkspaceId(): Promise<string | null> {
  const cookieStore = await cookies()
  return cookieStore.get(KEY)?.value ?? null
}
