'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { setupSchema, type SetupInput } from '@/lib/validators/auth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'

export function SetupForm() {
  const router = useRouter()
  const [step, setStep] = useState<1 | 2>(1)
  const [submitting, setSubmitting] = useState(false)

  const {
    register,
    handleSubmit,
    trigger,
    getValues,
    formState: { errors },
  } = useForm<SetupInput>({
    resolver: zodResolver(setupSchema),
    defaultValues: { siteName: '', siteDescription: '', username: '', email: '', password: '', confirmPassword: '' },
  })

  async function nextStep() {
    // 仅校验当前步字段
    const fields = step === 1 ? ['siteName', 'siteDescription'] : ['username', 'email', 'password', 'confirmPassword']
    const valid = await trigger(fields as (keyof SetupInput)[])
    if (valid) setStep(step === 1 ? 2 : 2)
  }

  async function onSubmit(data: SetupInput) {
    setSubmitting(true)
    try {
      const res = await fetch('/api/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const json = await res.json()
      if (!json.success) {
        toast.error(json.error?.message ?? '初始化失败')
        return
      }
      toast.success('初始化成功，正在进入后台…')
      router.push(json.data.redirectTo)
      router.refresh()
    } catch {
      toast.error('网络错误，请重试')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      {/* Honeypot */}
      <input type="text" tabIndex={-1} autoComplete="off" {...register('website')} className="hidden" aria-hidden />

      {step === 1 ? (
        <>
          <h2 className="text-lg font-medium">第 1 步 · 站点信息</h2>
          <div className="space-y-2">
            <Label htmlFor="siteName">站点名称</Label>
            <Input id="siteName" placeholder="我的博客" {...register('siteName')} />
            {errors.siteName && <p className="text-xs text-destructive">{errors.siteName.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="siteDescription">站点描述（可选）</Label>
            <Textarea id="siteDescription" rows={3} placeholder="一句话介绍你的博客" {...register('siteDescription')} />
            {errors.siteDescription && <p className="text-xs text-destructive">{errors.siteDescription.message}</p>}
          </div>
          <Button type="button" className="w-full" onClick={nextStep}>下一步</Button>
        </>
      ) : (
        <>
          <h2 className="text-lg font-medium">第 2 步 · 管理员账号</h2>
          <div className="space-y-2">
            <Label htmlFor="username">用户名</Label>
            <Input id="username" autoComplete="username" placeholder="admin" {...register('username')} />
            {errors.username && <p className="text-xs text-destructive">{errors.username.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">邮箱</Label>
            <Input id="email" type="email" autoComplete="email" placeholder="you@example.com" {...register('email')} />
            {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">密码</Label>
            <Input id="password" type="password" autoComplete="new-password" {...register('password')} />
            {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirmPassword">确认密码</Label>
            <Input id="confirmPassword" type="password" autoComplete="new-password" {...register('confirmPassword')} />
            {errors.confirmPassword && <p className="text-xs text-destructive">{errors.confirmPassword.message}</p>}
          </div>
          <div className="flex gap-3">
            <Button type="button" variant="secondary" onClick={() => setStep(1)}>上一步</Button>
            <Button type="submit" className="flex-1" disabled={submitting}>
              {submitting ? '创建中…' : '完成初始化'}
            </Button>
          </div>
        </>
      )}
    </form>
  )
}
