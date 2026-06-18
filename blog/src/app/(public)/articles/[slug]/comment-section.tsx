import { getApprovedComments } from '@/lib/db/queries/comments'
import { getCurrentUser } from '@/lib/auth'
import { formatDate } from '@/lib/utils'
import { CommentForm } from './comment-form'
import { ReplyButton } from './reply-button'

type FlatComment = {
  id: string
  postId: string
  parentId: string | null
  nickname: string
  content: string
  isAdmin: boolean
  createdAt: Date
}

const MAX_DEPTH = 3

export async function CommentSection({ postId }: { postId: string }) {
  const [flat, user] = await Promise.all([getApprovedComments(postId), getCurrentUser()])
  const isAdmin = !!user && user.role === 'admin'

  // 按 parentId 分组：null 为顶级
  const byParent = new Map<string | null, FlatComment[]>()
  for (const c of flat) {
    const key = c.parentId ?? null
    const arr = byParent.get(key) ?? []
    arr.push(c)
    byParent.set(key, arr)
  }

  function renderChildren(parentId: string | null, depth: number) {
    const children = byParent.get(parentId)
    if (!children || children.length === 0) return null
    return (
      <ul className={depth === 0 ? 'space-y-6' : 'mt-4 space-y-6'}>
        {children.map((c) => {
          const indent = Math.min(depth, MAX_DEPTH)
          return (
            <li key={c.id} style={{ paddingLeft: indent > 0 ? `${indent * 20}px` : 0 }}>
              <article className="border-l-2 border-border pl-4">
                <header className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-medium">{c.nickname}</span>
                  {c.isAdmin && (
                    <span className="rounded bg-primary px-1.5 py-0.5 text-[10px] font-medium text-primary-foreground">
                      博主
                    </span>
                  )}
                  <time className="font-mono text-xs text-muted-foreground">{formatDate(c.createdAt)}</time>
                </header>
                <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed">{c.content}</p>
                <div className="mt-2">
                  <ReplyButton postId={postId} parentId={c.id} isAdmin={isAdmin} />
                </div>
                {/* 递归渲染子评论 */}
                {renderChildren(c.id, depth + 1)}
              </article>
            </li>
          )
        })}
      </ul>
    )
  }

  return (
    <section className="mt-16 border-t border-border pt-10">
      <h2 className="mb-6 font-serif text-2xl font-semibold">评论 {flat.length > 0 && <span className="text-base font-normal text-muted-foreground">({flat.length})</span>}</h2>

      {/* 顶级评论表单 */}
      <div className="mb-10 rounded-lg border border-border bg-muted/30 p-4">
        <CommentForm postId={postId} isAdmin={isAdmin} />
      </div>

      {/* 评论列表 */}
      {flat.length === 0 ? (
        <p className="text-sm text-muted-foreground">还没有评论，来抢沙发吧。</p>
      ) : (
        renderChildren(null, 0)
      )}
    </section>
  )
}
