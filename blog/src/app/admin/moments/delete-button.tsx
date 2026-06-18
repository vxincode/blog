'use client'

import { useState, useTransition } from 'react'
import { Trash2, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { isNextRedirectError } from '@/lib/redirect-guard'
import { deleteMoment } from '@/lib/actions/moments'

export function DeleteMomentButton({ id }: { id: string }) {
  const [pending, startTransition] = useTransition()
  const [confirming, setConfirming] = useState(false)

  function handleDelete() {
    startTransition(async () => {
      try {
        await deleteMoment(id)
        toast.success('已删除')
      } catch (err) {
        if (isNextRedirectError(err)) throw err
        toast.error('删除失败')
      }
    })
  }

  if (confirming) {
    return (
      <span className="flex shrink-0 items-center gap-1 text-xs">
        <button onClick={handleDelete} disabled={pending} className="rounded bg-destructive px-2 py-1 text-white">
          {pending ? <Loader2 className="size-3 animate-spin" /> : '确认'}
        </button>
        <button onClick={() => setConfirming(false)} className="rounded border border-border px-2 py-1">取消</button>
      </span>
    )
  }

  return (
    <button
      onClick={() => setConfirming(true)}
      className="shrink-0 rounded p-1.5 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
      aria-label="删除"
    >
      <Trash2 className="size-4" />
    </button>
  )
}
