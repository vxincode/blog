import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { db } from '@/lib/db'
import { sessions } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { SESSION_COOKIE } from '@/lib/auth'

// POST /api/auth/logout —— 登出
export async function POST() {
  const store = await cookies()
  const token = store.get(SESSION_COOKIE)?.value
  if (token) {
    await db.delete(sessions).where(eq(sessions.token, token))
  }
  store.delete(SESSION_COOKIE)
  return NextResponse.json({ success: true, data: { redirectTo: '/' } })
}
