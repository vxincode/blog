'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, X, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { reviewGuestbook, deleteGuestbook } from '@/lib/actions/moderation'

export function ReviewButtons({ id, status }: { id: string; status: string }) {
  const [busy, setBusy] = useState(false)
  const router = useRouter()

  async function act(fn: () => Promise<void>, msg: string) {
    setBusy(true)
    try {
      await fn()
      toast.success(msg)
      router.refresh()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      {status !== 'approved' && (
        <button
          onClick={() => act(() => reviewGuestbook(id, 'approve'), '已通过')}
          disabled={busy}
          className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-xs transition hover:bg-primary/10 hover:text-primary"
        >
          <Check className="size-3" /> 通过
        </button>
      )}
      {status !== 'rejected' && (
        <button
          onClick={() => act(() => reviewGuestbook(id, 'reject'), '已拒绝')}
          disabled={busy}
          className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-xs transition hover:bg-muted"
        >
          <X className="size-3" /> 拒绝
        </button>
      )}
      <button
        onClick={() => {
          if (confirm('确认删除这条留言？')) act(() => deleteGuestbook(id), '已删除')
        }}
        disabled={busy}
        className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-xs text-destructive transition hover:bg-destructive/10"
      >
        <Trash2 className="size-3" /> 删除
      </button>
    </div>
  )
}
