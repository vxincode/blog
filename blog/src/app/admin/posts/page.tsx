import Link from 'next/link'
import { getAdminPosts } from '@/lib/db/queries/posts'
import { formatDate } from '@/lib/utils'
import { DeletePostButton } from './delete-button'
import { FlashToast } from '@/components/flash-toast'

export default async function AdminPostsPage() {
  const allPosts = await getAdminPosts()

  return (
    <div>
      <FlashToast />
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-serif text-2xl font-semibold">文章</h1>
        <Link
          href="/admin/posts/new"
          className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground transition hover:opacity-90"
        >
          写新文章
        </Link>
      </div>

      {allPosts.length === 0 ? (
        <p className="text-muted-foreground">还没有文章。</p>
      ) : (
        <div className="overflow-hidden rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-muted/50">
              <tr>
                <th className="px-4 py-3 text-left font-medium">标题</th>
                <th className="px-4 py-3 text-left font-medium">状态</th>
                <th className="hidden px-4 py-3 text-left font-medium sm:table-cell">浏览</th>
                <th className="hidden px-4 py-3 text-left font-medium sm:table-cell">日期</th>
                <th className="px-4 py-3 text-right font-medium">操作</th>
              </tr>
            </thead>
            <tbody>
              {allPosts.map((p) => (
                <tr key={p.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      {p.isPinned && <span className="text-xs text-primary">置顶</span>}
                      <span className="font-medium">{p.title}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded px-2 py-0.5 text-xs ${
                        p.status === 'published'
                          ? 'bg-primary/10 text-primary'
                          : p.status === 'draft'
                            ? 'bg-muted text-muted-foreground'
                            : 'bg-destructive/10 text-destructive'
                      }`}
                    >
                      {p.status === 'published' ? '已发布' : p.status === 'draft' ? '草稿' : '已归档'}
                    </span>
                  </td>
                  <td className="hidden px-4 py-3 text-muted-foreground sm:table-cell">{p.viewCount}</td>
                  <td className="hidden px-4 py-3 font-mono text-xs text-muted-foreground sm:table-cell">
                    {p.publishedAt ? formatDate(p.publishedAt) : formatDate(p.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <Link
                        href={`/admin/posts/${p.id}`}
                        className="rounded border border-border px-2 py-1 text-xs transition hover:bg-muted"
                      >
                        编辑
                      </Link>
                      <DeletePostButton id={p.id} title={p.title} />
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
