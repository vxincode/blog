import { NextRequest, NextResponse } from 'next/server'
import { incrementViewCount } from '@/lib/db/queries/posts'

/** 浏览量统计 API：客户端调用，避免 SSR/ISR 缓存虚增 */
export async function POST(request: NextRequest) {
  try {
    const { postId } = await request.json()
    if (typeof postId !== 'string' || !postId) {
      return NextResponse.json({ error: 'invalid' }, { status: 400 })
    }
    await incrementViewCount(postId)
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'failed' }, { status: 500 })
  }
}
