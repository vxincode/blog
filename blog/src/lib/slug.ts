import slugify from 'slugify'

/**
 * 生成 slug：slugify 后兜底为 fallback 或时间戳前缀。
 * 调用方应在外层用唯一约束 + onConflictDoNothing 兜底，避免并发碰撞。
 */
export function makeSlug(input: string, fallback?: string): string {
  const s = slugify(input, { lower: true, strict: true })
  return s || fallback || `item-${Date.now()}`
}
