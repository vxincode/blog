/**
 * 判断一个抛出的错误是否为 Next.js 的 redirect 信号。
 *
 * 背景：Server Action 内部调用 redirect() 时，Next.js 是通过抛出一个
 * digest 形如 "NEXT_REDIRECT;..." 的特殊错误来实现的。
 * 在客户端用 try/catch 包裹 Server Action 调用时，这个 redirect 信号也会被
 * catch 捕获，需要识别并原样 re-throw，否则会被误判为业务失败。
 *
 * 用 digest 字段判断，避免依赖 next 内部深路径。
 */
export function isNextRedirectError(err: unknown): boolean {
  if (typeof err !== 'object' || err === null) return false
  const digest = (err as { digest?: unknown }).digest
  return typeof digest === 'string' && digest.startsWith('NEXT_REDIRECT')
}
