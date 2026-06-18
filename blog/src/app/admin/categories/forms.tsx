'use client'

import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'

export function CategoryForm({ action }: { action: (formData: FormData) => Promise<{ error?: Record<string, string[]> } | void> }) {
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(formData: FormData) {
    setSubmitting(true)
    const res = await action(formData)
    if (res?.error) {
      toast.error(Object.values(res.error).flat().join('；'))
      setSubmitting(false)
    }
  }

  return (
    <form action={handleSubmit} className="flex flex-wrap gap-2">
      <Input name="name" placeholder="分类名称" required className="max-w-[140px]" />
      <Input name="slug" placeholder="slug（留空自动）" className="max-w-[140px]" />
      <Input name="description" placeholder="描述（可选）" className="max-w-[180px]" />
      <Button type="submit" size="sm" disabled={submitting}>
        {submitting ? '添加中…' : '添加分类'}
      </Button>
    </form>
  )
}

export function TagForm({ action }: { action: (formData: FormData) => Promise<{ error?: Record<string, string[]> } | void> }) {
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(formData: FormData) {
    setSubmitting(true)
    const res = await action(formData)
    if (res?.error) {
      toast.error(Object.values(res.error).flat().join('；'))
      setSubmitting(false)
    }
  }

  return (
    <form action={handleSubmit} className="flex gap-2">
      <Input name="name" placeholder="标签名" required className="max-w-[160px]" />
      <Input name="slug" placeholder="slug（留空自动）" className="max-w-[160px]" />
      <Button type="submit" size="sm" disabled={submitting}>
        {submitting ? '添加中…' : '添加标签'}
      </Button>
    </form>
  )
}
