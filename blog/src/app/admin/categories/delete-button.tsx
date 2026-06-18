'use client'

import { useState } from 'react'
import { X } from 'lucide-react'
import { toast } from 'sonner'
import { isNextRedirectError } from '@/lib/redirect-guard'

export function DeleteButton({
  id,
  name,
  action,
  small = false,
}: {
  id: string
  name: string
  action: (id: string) => Promise<void>
  small?: boolean
}) {
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)

  async function handleDelete() {
    setBusy(true)
    try {
      await action(id)
      toast.success('已删除')
    } catch (err) {
      if (isNextRedirectError(err)) throw err
      toast.error('删除失败')
      setBusy(false)
      setConfirming(false)
    }
  }

  if (small) {
    // 标签用的小 X
    if (!confirming) {
      return (
        <button
          onClick={() => setConfirming(true)}
          className="text-muted-foreground transition hover:text-destructive"
          aria-label={`删除 ${name}`}
        >
          <X className="size-3" />
        </button>
      )
    }
    return (
      <span className="flex items-center gap-0.5 text-destructive">
        <button onClick={handleDelete} disabled={busy} className="text-[10px] underline">
          {busy ? '…' : '确认'}
        </button>
        <button onClick={() => setConfirming(false)} className="text-[10px]">取消</button>
      </span>
    )
  }

  if (!confirming) {
    return (
      <button
        onClick={() => setConfirming(true)}
        className="text-xs text-destructive transition hover:underline"
      >
        删除
      </button>
    )
  }
  return (
    <span className="flex items-center gap-1 text-xs text-destructive">
      <button onClick={handleDelete} disabled={busy} className="underline">
        {busy ? '…' : `确认删「${name}」`}
      </button>
      <button onClick={() => setConfirming(false)}>取消</button>
    </span>
  )
}
