'use client'

import { useState } from 'react'
import { CommentForm } from './comment-form'

/** 「回复」按钮：点击后内联展开评论表单 */
export function ReplyButton({
  postId,
  parentId,
  isAdmin,
}: {
  postId: string
  parentId: string
  isAdmin: boolean
}) {
  const [open, setOpen] = useState(false)

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-xs text-muted-foreground transition-colors hover:text-foreground"
      >
        回复
      </button>
    )
  }

  return (
    <div className="mt-2">
      <CommentForm postId={postId} parentId={parentId} isAdmin={isAdmin} compact onCancel={() => setOpen(false)} />
    </div>
  )
}
