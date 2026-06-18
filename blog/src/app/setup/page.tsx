import { redirect } from 'next/navigation'
import { isSetupRequired } from '@/lib/setup'
import { SetupForm } from './setup-form'

export const metadata = { title: '初始化博客' }

export default async function SetupPage() {
  // 已完成初始化则禁止访问
  const needed = await isSetupRequired()
  if (!needed) redirect('/login')

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="font-serif text-3xl font-semibold">欢迎使用</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            首次使用，请设置站点信息和管理员账号
          </p>
        </div>
        <SetupForm />
      </div>
    </div>
  )
}
