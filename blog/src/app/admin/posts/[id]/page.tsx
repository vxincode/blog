import { notFound } from 'next/navigation'
import { getPostById } from '@/lib/db/queries/posts'
import { PostEditor } from '../post-editor'

export const metadata = { title: '编辑文章' }

export default async function EditPostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const post = await getPostById(id)
  if (!post) notFound()

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-6 font-serif text-2xl font-semibold">编辑文章</h1>
      <PostEditor
        mode="edit"
        postId={post.id}
        initial={{
          title: post.title,
          slug: post.slug,
          content: post.content,
          excerpt: post.excerpt ?? '',
          coverImage: post.coverImage ?? '',
          status: post.status === 'archived' ? 'draft' : post.status,
          isPinned: post.isPinned,
          seoTitle: post.seoTitle ?? '',
          seoDescription: post.seoDescription ?? '',
        }}
      />
    </div>
  )
}
