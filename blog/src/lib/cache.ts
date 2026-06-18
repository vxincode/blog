import { redis } from '@/lib/redis'

/**
 * 应用层缓存：cache-aside + 按标签（tag）批量失效。
 *
 * - 用法：在公开只读查询里包一层 `cache(key, tags, producer, ttl?)`。
 * - 失效：写操作（server actions）在改库后调用 `invalidate(...tags)`，
 *   同步删掉对应的缓存键，配合 Next.js 既有的 revalidatePath 双保险。
 * - 降级：Redis 未配置或出错时，自动回退到直接执行 producer（命中 DB），业务不中断。
 * - 序列化：Date 用 {$date: iso} 标记往返，保证 publishedAt.toISOString() 等
 *   依赖 Date 对象的代码在缓存命中后仍然正常工作。
 */

const PREFIX = 'blog:'
const TAG_PREFIX = PREFIX + 'tag:'
const DEFAULT_TTL = Number(process.env.REDIS_CACHE_TTL ?? 300)

// ---------- Date 安全的 JSON 往返 ----------

// ⚠️ 不能用 JSON.stringify 的 replacer 来识别 Date：规范里 Date.toJSON() 会先于
// replacer 执行，此时 Date 已经变成 ISO 字符串，`value instanceof Date` 恒为 false，
// 标记永远不会写入。所以必须【先递归把 Date 转成标记对象，再 stringify】。
function withDateMarkers(value: unknown): unknown {
  if (value instanceof Date) return { $date: value.toISOString() }
  if (Array.isArray(value)) return value.map(withDateMarkers)
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const k of Object.keys(value as object)) {
      out[k] = withDateMarkers((value as Record<string, unknown>)[k])
    }
    return out
  }
  return value
}

function dateReviver(_key: string, value: unknown): unknown {
  if (value && typeof value === 'object' && '$date' in (value as Record<string, unknown>)) {
    return new Date((value as { $date: string }).$date)
  }
  return value
}

function serialize(value: unknown): string {
  return JSON.stringify(withDateMarkers(value))
}

function deserialize<T>(raw: string): T {
  return JSON.parse(raw, dateReviver) as T
}

// ---------- 核心 API ----------

/**
 * 读：先查 Redis，未命中则执行 producer 并回填。
 * @param key    缓存键（不含前缀）
 * @param tags   归属标签，用于失效；同一份数据受多个标签影响时可传多个（如导航依赖页面）
 * @param producer 实际查 DB 的函数
 * @param ttl    秒，默认读 REDIS_CACHE_TTL / 300
 */
export async function cache<T>(
  key: string,
  tags: string[],
  producer: () => Promise<T>,
  ttl: number = DEFAULT_TTL,
): Promise<T> {
  if (!redis) return producer()

  const fullKey = PREFIX + key

  try {
    const hit = await redis.get(fullKey)
    if (hit != null) return deserialize<T>(hit)
  } catch {
    // 读失败 → 继续走 DB
  }

  const value = await producer()

  try {
    const multi = redis.multi()
    multi.set(fullKey, serialize(value), 'EX', ttl)
    for (const tag of tags) {
      multi.sadd(TAG_PREFIX + tag, fullKey)
      // 标签集合自身也给个 TTL，避免冷数据堆积（取缓存 TTL 的 2 倍，至少 1 小时）
      multi.expire(TAG_PREFIX + tag, Math.max(ttl * 2, 3600))
    }
    await multi.exec()
  } catch {
    // 回填失败 → 不影响本次返回
  }

  return value
}

/**
 * 按标签失效：删除该标签下所有缓存键，再删标签集合本身。
 * 可一次传多个标签。
 */
export async function invalidate(...tags: string[]): Promise<void> {
  if (!redis) return
  try {
    for (const tag of tags) {
      const tagKey = TAG_PREFIX + tag
      const keys = await redis.smembers(tagKey)
      if (keys.length > 0) {
        await redis.del(...keys)
      }
      await redis.del(tagKey)
    }
  } catch {
    // 失效失败：最多让缓存多活到 TTL，不阻塞写流程
  }
}
