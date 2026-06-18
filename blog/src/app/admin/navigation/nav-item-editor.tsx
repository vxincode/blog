'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { isNextRedirectError } from '@/lib/redirect-guard'
import { createNavItem, updateNavItem } from '@/lib/actions/navItems'

interface PageOption {
  id: string
  title: string
  slug: string
}

interface NavItemEditorProps {
  mode: 'create' | 'edit'
  itemId?: string
  pages: PageOption[]
  initial?: {
    label: string
    type: 'page' | 'custom'
    href: string | null
    pageId: string | null
    sortOrder: number
    isVisible: boolean
    openInNewTab: boolean
  }
}

export function NavItemEditor({ mode, itemId, pages, initial }: NavItemEditorProps) {
  const router = useRouter()
  const [submitting, setSubmitting] = useState(false)
  const [type, setType] = useState<'page' | 'custom'>(initial?.type ?? 'custom')

  async function handleSubmit(formData: FormData) {
    setSubmitting(true)
    try {
      const res = mode === 'create' ? await createNavItem(formData) : await updateNavItem(itemId!, formData)
      if (res?.error) {
        toast.error(Object.values(res.error).flat().join('；'))
        setSubmitting(false)
      }
    } catch (err) {
      if (isNextRedirectError(err)) throw err
      toast.error('保存失败')
      setSubmitting(false)
    }
  }

  return (
    <form action={handleSubmit} className="space-y-6">
      <div className="space-y-1.5">
        <Label htmlFor="label">显示名称</Label>
        <Input id="label" name="label" defaultValue={initial?.label} required maxLength={50} placeholder="如：首页、GitHub" />
      </div>

      {/* 类型切换 */}
      <div className="space-y-1.5">
        <Label>链接类型</Label>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setType('custom')}
            className={`rounded-md border px-4 py-2 text-sm transition ${
              type === 'custom' ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:bg-muted'
            }`}
          >
            自定义链接
          </button>
          <button
            type="button"
            onClick={() => setType('page')}
            className={`rounded-md border px-4 py-2 text-sm transition ${
              type === 'page' ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:bg-muted'
            }`}
          >
            关联页面
          </button>
        </div>
        {/* 隐藏字段传递类型 */}
        <input type="hidden" name="type" value={type} />
      </div>

      {type === 'custom' ? (
        <div className="space-y-1.5">
          <Label htmlFor="href">链接地址 (URL)</Label>
          <Input
            id="href"
            name="href"
            defaultValue={initial?.href ?? ''}
            placeholder="/articles 或 https://github.com/yourname"
          />
          <p className="text-xs text-muted-foreground">站内路径以 / 开头；外部链接请带 https://</p>
        </div>
      ) : (
        <div className="space-y-1.5">
          <Label htmlFor="pageId">关联页面</Label>
          {pages.length === 0 ? (
            <p className="rounded-md border border-dashed border-border p-3 text-sm text-muted-foreground">
              暂无已发布页面。请先在「页面」管理中创建并发布一个页面。
            </p>
          ) : (
            <select
              id="pageId"
              name="pageId"
              defaultValue={initial?.pageId ?? ''}
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
            >
              <option value="" disabled>选择页面…</option>
              {pages.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}（/{p.slug}）
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      {/* 排序与开关 */}
      <div className="grid gap-4 rounded-lg border border-border p-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="sortOrder">排序（数字越小越靠前）</Label>
          <Input
            id="sortOrder"
            name="sortOrder"
            type="number"
            min={0}
            defaultValue={initial?.sortOrder ?? 0}
          />
        </div>
        <div className="flex items-end">
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="isVisible"
              defaultChecked={initial?.isVisible ?? true}
              className="size-4"
            />
            显示在导航
          </label>
        </div>
        <div className="flex items-end">
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="openInNewTab"
              defaultChecked={initial?.openInNewTab ?? false}
              className="size-4"
            />
            新标签页打开
          </label>
        </div>
      </div>

      <div className="flex justify-end gap-3">
        <Button type="button" variant="secondary" onClick={() => router.back()}>取消</Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? '保存中…' : mode === 'create' ? '创建' : '保存'}
        </Button>
      </div>
    </form>
  )
}
