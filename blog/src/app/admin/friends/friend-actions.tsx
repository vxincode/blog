'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, X, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { reviewFriendRequest, deleteFriendRequest, deleteFriend, toggleFriendVisibility } from '@/lib/actions/moderation'

interface Props {
  type: 'request' | 'friend'
  id: string
  visible?: boolean
}

export function FriendActions({ type, id, visible }: Props) {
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

  if (type === 'request') {
    return (
      <div className="flex gap-2">
        <button
          onClick={() => act(() => reviewFriendRequest(id, 'approve'), '已通过，已添加到友邻列表')}
          disabled={busy}
          className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-xs transition hover:bg-primary/10 hover:text-primary"
        >
          <Check className="size-3" /> 通过
        </button>
        <button
          onClick={() => act(() => reviewFriendRequest(id, 'reject'), '已拒绝')}
          disabled={busy}
          className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-xs transition hover:bg-muted"
        >
          <X className="size-3" /> 拒绝
        </button>
        <button
          onClick={() => confirm('删除该申请？') && act(() => deleteFriendRequest(id), '已删除')}
          disabled={busy}
          className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-xs text-destructive transition hover:bg-destructive/10"
        >
          <Trash2 className="size-3" />
        </button>
      </div>
    )
  }

  return (
    <div className="flex gap-2">
      <button
        onClick={() => act(() => toggleFriendVisibility(id, !visible), visible ? '已隐藏' : '已显示')}
        disabled={busy}
        className="rounded border border-border px-2 py-1 text-xs transition hover:bg-muted"
      >
        {visible ? '隐藏' : '显示'}
      </button>
      <button
        onClick={() => confirm('确认删除该友邻？') && act(() => deleteFriend(id), '已删除')}
        disabled={busy}
        className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-xs text-destructive transition hover:bg-destructive/10"
      >
        <Trash2 className="size-3" /> 删除
      </button>
    </div>
  )
}
