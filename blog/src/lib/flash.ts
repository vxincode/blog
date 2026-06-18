import { cookies } from 'next/headers'
import { FLASH_COOKIE, FLASH_MAX_AGE } from '@/lib/flash-shared'

/**
 * 在 server action 成功后写入一次性消息。
 * 配合客户端的 FlashToast 组件读取后立即清除。
 */
export async function setFlash(
  message: string,
  type: 'success' | 'error' = 'success'
) {
  const payload = JSON.stringify({ type, message })
  const store = await cookies()
  store.set(FLASH_COOKIE, payload, {
    maxAge: FLASH_MAX_AGE,
    httpOnly: false,
    sameSite: 'lax',
    path: '/',
  })
}
