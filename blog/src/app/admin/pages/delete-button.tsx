'use client'

import { useState, useTransition } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { isNextRedirectError } from '@/lib/redirect-guard'
import { deletePage } from '@/lib/actions/pages'

export function DeletePageButton({ id, title }: { id: string; title: string }) {
  const [confirming, setConfirming] = useState(false)
  const [pending, startTransition] = useTransition()

  function handleDelete() {
    startTransition(async () => {
      try {
        await deletePage(id)
        toast.success('已删除')
      } catch (err) {
        if (isNextRedirectError(err)) throw err
        toast.error('删除失败')
      }
    })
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
    <span className="inline-flex items-center gap-1">
      <button
        onClick={handleDelete}
        disabled={pending}
        className="rounded bg-destructive px-2 py-1 text-xs text-white"
      >
        {pending ? <Loader2 className="size-3 animate-spin" /> : `删除「${title}」?`}
      </button>
      <button onClick={() => setConfirming(false)} className="rounded border border-border px-2 py-1 text-xs">
        取消
      </button>
    </span>
  )
}
