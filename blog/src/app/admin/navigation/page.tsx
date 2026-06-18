import Link from 'next/link'
import { getAdminNavItems } from '@/lib/db/queries/navItems'
import { DeleteNavItemButton } from './delete-button'

export const metadata = { title: '导航管理' }

export default async function AdminNavigationPage() {
  const items = await getAdminNavItems()

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-serif text-2xl font-semibold">导航管理</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            管理顶部导航菜单项。可修改名称、调整排序、隐藏/删除现有项，或新增指向内部页面 / 任意链接的项。
          </p>
        </div>
        <Link
          href="/admin/navigation/new"
          className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground transition hover:opacity-90"
        >
          新增导航项
        </Link>
      </div>

      {items.length === 0 ? (
        <p className="text-muted-foreground">
          还没有导航项。运行 <code className="rounded bg-muted px-1.5 py-0.5 text-xs">bun run scripts/seed-nav.ts</code> 写入默认菜单，或点击右上角「新增导航项」。
        </p>
      ) : (
        <div className="overflow-hidden rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-muted/50">
              <tr>
                <th className="px-4 py-3 text-left font-medium">名称</th>
                <th className="px-4 py-3 text-left font-medium">目标</th>
                <th className="hidden px-4 py-3 text-center font-medium sm:table-cell">排序</th>
                <th className="px-4 py-3 text-center font-medium">可见</th>
                <th className="px-4 py-3 text-right font-medium">操作</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                // 解析目标展示
                let target = '—'
                if (item.type === 'page') {
                  target = item.pageTitle
                    ? `页面：${item.pageTitle}（/${item.pageSlug}）`
                    : '⚠ 关联页面已删除'
                } else {
                  target = item.href ?? '—'
                }
                return (
                  <tr key={item.id} className="border-b border-border last:border-0">
                    <td className="px-4 py-3 font-medium">
                      {item.label}
                      {item.openInNewTab && (
                        <span className="ml-1 text-xs text-muted-foreground">↗</span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{target}</td>
                    <td className="hidden px-4 py-3 text-center text-muted-foreground sm:table-cell">{item.sortOrder}</td>
                    <td className="px-4 py-3 text-center">
                      {item.isVisible ? (
                        <span className="rounded bg-primary/10 px-1.5 py-0.5 text-xs text-primary">显示</span>
                      ) : (
                        <span className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">隐藏</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <Link
                          href={`/admin/navigation/${item.id}`}
                          className="rounded border border-border px-2 py-1 text-xs transition hover:bg-muted"
                        >
                          编辑
                        </Link>
                        <DeleteNavItemButton id={item.id} label={item.label} />
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
