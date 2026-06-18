'use client'

import { useState } from 'react'
import { deleteNavItem } from '@/lib/actions/navItems'

export function DeleteNavItemButton({ id, label }: { id: string; label: string }) {
  const [confirming, setConfirming] = useState(false)

  if (confirming) {
    return (
      <span className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => deleteNavItem(id)}
          aria-label={`确认删除导航项「${label}」`}
          className="rounded bg-destructive px-2 py-1 text-xs text-white transition hover:opacity-90"
        >
          确认删除
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="rounded border border-border px-2 py-1 text-xs transition hover:bg-muted"
        >
          取消
        </button>
      </span>
    )
  }

  return (
    <button
      type="button"
      onClick={() => setConfirming(true)}
      aria-label={`删除导航项「${label}」`}
      className="rounded border border-border px-2 py-1 text-xs text-destructive transition hover:bg-destructive/10"
    >
      删除
    </button>
  )
}
