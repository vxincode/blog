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
import { submitGuestbook } from '@/lib/actions/interactions'

const schema = z.object({
  nickname: z.string().min(1, '昵称不能为空').max(50),
  email: z.string().email('邮箱格式不正确').optional().or(z.literal('')),
  content: z.string().min(1, '内容不能为空').max(500, '不超过 500 字'),
})

type FormValues = z.infer<typeof schema>

export function GuestbookForm() {
  const [submitting, setSubmitting] = useState(false)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  async function onSubmit(data: FormValues) {
    setSubmitting(true)
    const fd = new FormData()
    Object.entries(data).forEach(([k, v]) => fd.set(k, v ?? ''))
    try {
      const res = await submitGuestbook(fd)
      if (res?.success) {
        toast.success(res.message)
        reset()
      } else {
        toast.error('提交失败，请检查输入')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <input type="text" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <div className="space-y-1.5">
        <Label htmlFor="g-nickname">昵称 *</Label>
        <Input id="g-nickname" {...register('nickname')} />
        {errors.nickname && <p className="text-xs text-destructive">{errors.nickname.message}</p>}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="g-content">留言内容 *</Label>
        <Textarea id="g-content" rows={3} {...register('content')} />
        {errors.content && <p className="text-xs text-destructive">{errors.content.message}</p>}
      </div>
      <Button type="submit" disabled={submitting} className="w-full">
        {submitting ? '提交中…' : '提交留言'}
      </Button>
    </form>
  )
}
