'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { deletePost } from '@/lib/actions/posts'

export function DeletePostButton({ id, title }: { id: string; title: string }) {
  const [confirming, setConfirming] = useState(false)
  const router = useRouter()

  async function handleDelete() {
    await deletePost(id)
    toast.success('已删除')
    router.refresh()
  }

  if (!confirming) {
    return (
      <button
        onClick={() => setConfirming(true)}
        className="rounded border border-border px-2 py-1 text-xs text-destructive transition hover:bg-destructive/10"
      >
        删除
      </button>
    )
  }
  return (
    <span className="inline-flex gap-1">
      <button
        onClick={handleDelete}
        className="rounded bg-destructive px-2 py-1 text-xs text-white transition hover:opacity-90"
      >
        确认删除「{title}」？
      </button>
      <button
        onClick={() => setConfirming(false)}
        className="rounded border border-border px-2 py-1 text-xs"
      >
        取消
      </button>
    </span>
  )
}
