'use client'

import { useEffect } from 'react'

/** 客户端浏览量统计：页面加载后发一次请求，避免 SSR/ISR 缓存导致虚增 */
export function ViewTracker({ postId }: { postId: string }) {
  useEffect(() => {
    fetch(`/api/view`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ postId }),
    }).catch(() => {})
  }, [postId])
  return null
}
