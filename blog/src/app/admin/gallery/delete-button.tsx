'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { isNextRedirectError } from '@/lib/redirect-guard'
import { deleteAlbum } from '@/lib/actions/gallery'

export function DeleteAlbumButton({ id, title }: { id: string; title: string }) {
  const [confirming, setConfirming] = useState(false)
  const router = useRouter()

  async function handleDelete() {
    try {
      await deleteAlbum(id)
      toast.success('已删除')
      router.refresh()
    } catch (err) {
      if (isNextRedirectError(err)) throw err
      toast.error('删除失败')
    }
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
      <button onClick={() => setConfirming(false)} className="rounded border border-border px-2 py-1 text-xs">
        取消
      </button>
    </span>
  )
}
