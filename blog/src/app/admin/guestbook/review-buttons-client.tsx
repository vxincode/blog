'use client'

import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { reviewGuestbook, deleteGuestbook } from '@/lib/actions/moderation'

/** 留言专用的审核/驳回/删除按钮，直接绑定 server action */
export function GuestbookReviewButtons({ messageId }: { messageId: string }) {
  const [pending, startTransition] = useTransition()
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  const btn = 'px-2 py-1 text-xs'

  function run(fn: () => Promise<void>, successMsg: string) {
    startTransition(async () => {
      try {
        await fn()
        toast.success(successMsg)
      } catch {
        toast.error('操作失败')
      }
    })
  }

  return (
    <div className="flex items-center gap-1.5">
      <button
        disabled={pending}
        onClick={() => run(() => reviewGuestbook(messageId, 'approve'), '已通过')}
        className={`rounded border border-primary/30 bg-primary/10 text-primary transition hover:bg-primary/20 disabled:opacity-50 ${btn}`}
      >
        通过
      </button>
      <button
        disabled={pending}
        onClick={() => run(() => reviewGuestbook(messageId, 'reject'), '已驳回')}
        className={`rounded border border-border transition hover:bg-muted disabled:opacity-50 ${btn}`}
      >
        驳回
      </button>
      {!confirmingDelete ? (
        <button
          disabled={pending}
          onClick={() => setConfirmingDelete(true)}
          className={`rounded border border-border text-destructive transition hover:bg-destructive/10 disabled:opacity-50 ${btn}`}
        >
          删除
        </button>
      ) : (
        <span className="flex items-center gap-1">
          <button
            disabled={pending}
            onClick={() => run(() => deleteGuestbook(messageId), '已删除')}
            className={`rounded bg-destructive text-white transition hover:opacity-90 disabled:opacity-50 ${btn}`}
          >
            确认?
          </button>
          <button
            onClick={() => setConfirmingDelete(false)}
            className={`rounded border border-border ${btn}`}
          >
            取消
          </button>
        </span>
      )}
    </div>
  )
}
