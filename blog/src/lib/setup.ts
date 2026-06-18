import { db } from '@/lib/db'
import { users } from '@/lib/db/schema'
import { sql } from 'drizzle-orm'

// 内存缓存，避免每次请求都查 DB（5 分钟刷新一次）
let cached: { value: boolean; ts: number } | null = null
const CACHE_TTL = 5 * 60 * 1000

export async function isSetupRequired(): Promise<boolean> {
  // 环境变量双保险：明确标记完成则跳过
  if (process.env.SETUP_COMPLETED === 'true') {
    return false
  }

  const now = Date.now()
  if (cached && now - cached.ts < CACHE_TTL) {
    return cached.value
  }

  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(users)
    .limit(1)

  const value = !row || row.count === 0
  cached = { value, ts: now }
  return value
}

// 引导完成后清除缓存（供 /api/setup 调用）
export function invalidateSetupCache() {
  cached = null
}
