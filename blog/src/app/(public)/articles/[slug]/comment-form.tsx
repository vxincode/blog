'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import { submitComment } from '@/lib/actions/interactions'

const schema = z.object({
  nickname: z.string().max(50).optional(),
  email: z.string().email('邮箱格式不正确').optional().or(z.literal('')),
  content: z.string().min(1, '内容不能为空').max(500, '不超过 500 字'),
})

type FormValues = z.infer<typeof schema>

export function CommentForm({
  postId,
  parentId,
  isAdmin,
  placeholder,
  compact,
  onCancel,
}: {
  postId: string
  parentId?: string | null
  isAdmin: boolean
  placeholder?: string
  compact?: boolean
  onCancel?: () => void
}) {
  const [submitting, setSubmitting] = useState(false)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  async function onSubmit(data: FormValues) {
    // 游客必须填昵称（博主模式 nickname 由 server 端用博主名覆盖）
    if (!isAdmin && !data.nickname?.trim()) {
      toast.error('请填写昵称')
      return
    }
    setSubmitting(true)
    const fd = new FormData()
    fd.set('postId', postId)
    if (parentId) fd.set('parentId', parentId)
    fd.set('nickname', isAdmin ? '博主' : data.nickname!)
    fd.set('email', data.email ?? '')
    fd.set('content', data.content)
    try {
      const res = await submitComment(fd)
      if (res?.success) {
        toast.success(res.message)
        reset()
        onCancel?.()
      } else if (res?.error) {
        toast.error(Object.values(res.error).flat().join('；'))
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
      <input type="text" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

      {/* 博主模式只填内容；游客需填昵称 */}
      {!isAdmin && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor={`c-nick-${parentId ?? 'root'}`} className="text-xs">
              昵称 *
            </Label>
            <Input id={`c-nick-${parentId ?? 'root'}`} {...register('nickname')} className="h-9" />
            {errors.nickname && <p className="text-xs text-destructive">{errors.nickname.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`c-email-${parentId ?? 'root'}`} className="text-xs">
              邮箱（可选）
            </Label>
            <Input
              id={`c-email-${parentId ?? 'root'}`}
              type="email"
              placeholder="won't be shown"
              {...register('email')}
              className="h-9"
            />
            {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
          </div>
        </div>
      )}

      <div className="space-y-1.5">
        <Textarea
          rows={compact ? 3 : 4}
          placeholder={placeholder ?? (isAdmin ? '博主回复…' : '写下你的评论…')}
          {...register('content')}
        />
        {errors.content && <p className="text-xs text-destructive">{errors.content.message}</p>}
      </div>

      <div className="flex items-center justify-end gap-2">
        {onCancel && (
          <Button type="button" variant="ghost" size="sm" onClick={onCancel} disabled={submitting}>
            取消
          </Button>
        )}
        <Button type="submit" size="sm" disabled={submitting}>
          {submitting ? '提交中…' : isAdmin ? '发布回复' : '发表评论'}
        </Button>
      </div>
    </form>
  )
}
