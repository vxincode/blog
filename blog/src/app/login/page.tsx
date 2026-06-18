import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { LoginForm } from './login-form'

export const metadata = { title: '登录' }

export default async function LoginPage() {
  // 已登录则跳后台
  const user = await getCurrentUser()
  if (user) redirect('/admin')

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="font-serif text-3xl font-semibold">登录</h1>
          <p className="mt-2 text-sm text-muted-foreground">管理后台</p>
        </div>
        <LoginForm />
      </div>
    </div>
  )
}
