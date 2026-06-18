'use client'

import { useState, useTransition } from 'react'
import { toast } from 'sonner'

interface ReviewButtonsProps {
  onApprove: () => Promise<void>
  onReject?: () => Promise<void>
  onDelete?: () => Promise<void>
  approveLabel?: string
  size?: 'sm' | 'md'
}

/** 通用的 审核/驳回/删除 按钮组，带 loading 和 toast */
export function ReviewButtons({
  onApprove,
  onReject,
  onDelete,
  approveLabel = '通过',
  size = 'sm',
}: ReviewButtonsProps) {
  const [pending, startTransition] = useTransition()
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  const btn = size === 'sm' ? 'px-2 py-1 text-xs' : 'px-3 py-1.5 text-sm'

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
        onClick={() => run(onApprove, '已通过')}
        className={`rounded border border-primary/30 bg-primary/10 text-primary transition hover:bg-primary/20 disabled:opacity-50 ${btn}`}
      >
        {approveLabel}
      </button>
      {onReject && (
        <button
          disabled={pending}
          onClick={() => run(onReject, '已驳回')}
          className={`rounded border border-border transition hover:bg-muted disabled:opacity-50 ${btn}`}
        >
          驳回
        </button>
      )}
      {onDelete && !confirmingDelete && (
        <button
          disabled={pending}
          onClick={() => setConfirmingDelete(true)}
          className={`rounded border border-border text-destructive transition hover:bg-destructive/10 disabled:opacity-50 ${btn}`}
        >
          删除
        </button>
      )}
      {onDelete && confirmingDelete && (
        <span className="flex items-center gap-1">
          <button
            disabled={pending}
            onClick={() => run(onDelete, '已删除')}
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
