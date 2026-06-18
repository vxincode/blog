'use client'

import { useEffect } from 'react'
import { toast } from 'sonner'
import { FLASH_COOKIE } from '@/lib/flash-shared'

/**
 * 读取一次性 flash cookie 并弹 toast。
 * 挂在目标页（如列表页）顶部，redirect 到达后自动消费。
 */
export function FlashToast() {
  useEffect(() => {
    const match = document.cookie
      .split('; ')
      .find((c) => c.startsWith(`${FLASH_COOKIE}=`))
    if (!match) return

    // 立即清除，避免刷新重复弹
    document.cookie = `${FLASH_COOKIE}=; max-age=0; path=/`

    try {
      const { type, message } = JSON.parse(
        decodeURIComponent(match.split('=')[1] ?? '')
      )
      if (type === 'success') toast.success(message)
      else if (type === 'error') toast.error(message)
    } catch {
      // cookie 解析失败，静默忽略
    }
  }, [])

  return null
}
