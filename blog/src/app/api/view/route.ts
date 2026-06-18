import { NextRequest, NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { incrementViewCount } from '@/lib/db/queries/posts'
import { isPostPublished } from '@/lib/db/queries/posts'
import { redis } from '@/lib/redis'
import crypto from 'node:crypto'

// 同一 IP 对同一文章的去重窗口：窗口内重复访问只计一次浏览。
const VIEW_DEDUP_TTL = 300 // 秒（5 分钟）

/** 浏览量统计 API：客户端调用，避免 SSR/ISR 缓存虚增 */
export async function POST(request: NextRequest) {
  try {
    const { postId } = await request.json()
    if (typeof postId !== 'string' || !postId) {
      return NextResponse.json({ error: 'invalid' }, { status: 400 })
    }

    // 仅对已发布文章计数：防止对草稿/不存在 ID 的盲打虚增
    if (!(await isPostPublished(postId))) {
      return NextResponse.json({ ok: true }) // 静默成功，不暴露是否存在
    }

    // 同 IP+文章去重（Redis 可用时；未配置则放行，接受轻度重复计数）
    if (redis) {
      const h = await headers()
      const forwarded = h.get('x-forwarded-for')
      const ip = (forwarded ? forwarded.split(',')[0] : h.get('x-real-ip') ?? '').trim()
      const dedupKey = `view:${crypto.createHash('sha256').update(ip + postId).digest('hex')}`
      // SETNX + EX：首次访问设置成功(返回1)才计数，窗口内重复返回 null
      const set = await redis.set(dedupKey, '1', 'EX', VIEW_DEDUP_TTL, 'NX')
      if (set !== 'OK') {
        return NextResponse.json({ ok: true })
      }
    }

    await incrementViewCount(postId)
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'failed' }, { status: 500 })
  }
}
