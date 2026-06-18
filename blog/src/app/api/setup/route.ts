import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { users, siteSettings } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { setupSchema } from '@/lib/validators/auth'
import { hashPassword, createSession } from '@/lib/auth'
import { isSetupRequired, invalidateSetupCache } from '@/lib/setup'

// POST /api/setup —— 引导初始化，创建首个管理员
export async function POST(req: Request) {
  // 安全前提：仅数据库无管理员时允许
  const setupNeeded = await isSetupRequired()
  if (!setupNeeded) {
    return NextResponse.json(
      { success: false, error: { code: 'SETUP_ALREADY_DONE', message: '初始化已完成' } },
      { status: 403 },
    )
  }

  const body = await req.json().catch(() => null)
  if (!body) {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', message: '请求体无效' } },
      { status: 400 },
    )
  }

  // Honeypot：website 字段非空说明是机器人
  if (body.website) {
    return NextResponse.json({ success: true, data: { status: 'pending' } })
  }

  const parsed = setupSchema.safeParse(body)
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

  const { siteName, siteDescription, username, email, password } = parsed.data

  // 检查唯一性
  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.username, username))
    .limit(1)
  if (existing) {
    return NextResponse.json(
      { success: false, error: { code: 'CONFLICT', message: '用户名已被占用', fieldErrors: { username: ['用户名已被占用'] } } },
      { status: 409 },
    )
  }

  const passwordHash = await hashPassword(password)

  // 创建管理员
  const [user] = await db
    .insert(users)
    .values({
      username,
      email,
      passwordHash,
      role: 'admin',
    })
    .returning()

  // 创建站点设置（单行表，id=1）
  await db
    .insert(siteSettings)
    .values({
      id: 1,
      siteName,
      siteDescription: siteDescription || null,
      authorName: username,
    })
    .onConflictDoUpdate({
      target: siteSettings.id,
      set: {
        siteName,
        siteDescription: siteDescription || null,
        updatedAt: new Date(),
      },
    })

  // 自动登录
  await createSession(user.id)

  // 失效引导缓存
  invalidateSetupCache()

  // 关键：构建期（空库）会把前台首页/布局预渲染成"跳转 /setup"的静态产物，
  // setup 完成后必须整体失效前台路由缓存，否则访客仍会被旧缓存重定向到 /setup。
  revalidatePath('/', 'layout')

  return NextResponse.json({
    success: true,
    data: { userId: user.id, redirectTo: '/admin' },
  })
}
