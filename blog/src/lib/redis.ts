import Redis from 'ioredis'

/**
 * Redis 客户端单例。
 *
 * 设计要点：
 * - REDIS_URL 未配置时返回 null（本地开发或未启用缓存），调用方据此走直连 DB 降级。
 * - 单例挂在 globalThis 上，避免开发期热重载重复建连。
 * - 所有错误都在这里吞掉并打日志；真正的读写在 lib/cache.ts 里用 try/catch 兜底，
 *   因此 Redis 临时不可用绝不会让业务请求失败。
 */

const globalForRedis = globalThis as unknown as { __redis?: Redis | null }

function createClient(): Redis | null {
  const url = process.env.REDIS_URL
  if (!url) return null
  const client = new Redis(url, {
    // 单次请求重试 1 次后放弃（交由上层降级），避免接口卡死
    maxRetriesPerRequest: 1,
    enableReadyCheck: true,
    retryStrategy: (times) => Math.min(times * 200, 1000),
  })
  client.on('error', (err) => {
    // 连接级错误：仅记录，不抛出
    console.error('[redis] connection error:', err.message)
  })
  return client
}

export const redis: Redis | null = globalForRedis.__redis ?? createClient()

if (process.env.NODE_ENV !== 'production') globalForRedis.__redis = redis

/** Redis 是否就绪可用（未配置或未连上时为 false） */
export function redisReady(): boolean {
  return !!redis
}
