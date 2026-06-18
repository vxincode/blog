import Link from 'next/link'
import { getAdminPages } from '@/lib/db/queries/pages'
import { DeletePageButton } from './delete-button'

export const metadata = { title: '页面管理' }

export default async function AdminPagesPage() {
  const allPages = await getAdminPages()

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-serif text-2xl font-semibold">页面管理</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            管理独立内容页面（如「关于」等）。如需让页面出现在顶部导航，请到「导航」里新增一项并关联此页面。
          </p>
        </div>
        <Link
          href="/admin/pages/new"
          className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground transition hover:opacity-90"
        >
          新建页面
        </Link>
      </div>

      {allPages.length === 0 ? (
        <p className="text-muted-foreground">还没有自定义页面。</p>
      ) : (
        <div className="overflow-hidden rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-muted/50">
              <tr>
                <th className="px-4 py-3 text-left font-medium">标题</th>
                <th className="hidden px-4 py-3 text-left font-medium sm:table-cell">路径</th>
                <th className="hidden px-4 py-3 text-left font-medium sm:table-cell">状态</th>
                <th className="px-4 py-3 text-right font-medium">操作</th>
              </tr>
            </thead>
            <tbody>
              {allPages.map((p) => (
                <tr key={p.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3 font-medium">{p.title}</td>
                  <td className="hidden px-4 py-3 font-mono text-xs text-muted-foreground sm:table-cell">/{p.slug}</td>
                  <td className="hidden px-4 py-3 sm:table-cell">
                    <span className={`rounded px-2 py-0.5 text-xs ${p.status === 'published' ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>
                      {p.status === 'published' ? '已发布' : '草稿'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <Link href={`/admin/pages/${p.id}`} className="rounded border border-border px-2 py-1 text-xs transition hover:bg-muted">
                        编辑
                      </Link>
                      <DeletePageButton id={p.id} title={p.title} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
