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
import { submitFriendRequest } from '@/lib/actions/interactions'

const schema = z.object({
  name: z.string().min(1, '名称不能为空').max(100),
  url: z.string().url('请输入有效的网址'),
  description: z.string().max(200).optional().or(z.literal('')),
  email: z.string().email('邮箱格式不正确').optional().or(z.literal('')),
})

type FormValues = z.infer<typeof schema>

export function FriendForm() {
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
      const res = await submitFriendRequest(fd)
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
        <Label htmlFor="f-name">站点名称 *</Label>
        <Input id="f-name" {...register('name')} />
        {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="f-url">站点网址 *</Label>
        <Input id="f-url" placeholder="https://" {...register('url')} />
        {errors.url && <p className="text-xs text-destructive">{errors.url.message}</p>}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="f-desc">简介</Label>
        <Textarea id="f-desc" rows={2} {...register('description')} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="f-email">邮箱（可选）</Label>
        <Input id="f-email" type="email" {...register('email')} />
        {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
      </div>
      <Button type="submit" disabled={submitting} className="w-full">
        {submitting ? '提交中…' : '提交申请'}
      </Button>
    </form>
  )
}
