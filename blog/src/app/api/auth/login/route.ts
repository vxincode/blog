import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { users } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { loginSchema } from '@/lib/validators/auth'
import { verifyPassword, createSession } from '@/lib/auth'

// POST /api/auth/login —— 用户名密码登录
export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  if (!body) {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', message: '请求体无效' } },
      { status: 400 },
    )
  }

  // Honeypot
  if (body.website) {
    return NextResponse.json({ success: true, data: { redirectTo: '/admin' } })
  }

  const parsed = loginSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: '提交内容有误',
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
      },
      { status: 400 },
    )
  }

  const { username, password } = parsed.data

  const [user] = await db.select().from(users).where(eq(users.username, username)).limit(1)

  // 统一错误信息，防用户名枚举
  if (!user) {
    return NextResponse.json(
      { success: false, error: { code: 'INVALID_CREDENTIALS', message: '用户名或密码错误' } },
      { status: 401 },
    )
  }

  const valid = await verifyPassword(password, user.passwordHash)
  if (!valid) {
    return NextResponse.json(
      { success: false, error: { code: 'INVALID_CREDENTIALS', message: '用户名或密码错误' } },
      { status: 401 },
    )
  }

  await createSession(user.id)

  return NextResponse.json({ success: true, data: { redirectTo: '/admin' } })
}
