import { notFound } from 'next/navigation'
import { getPageById } from '@/lib/db/queries/pages'
import { PageEditor } from '../page-editor'

export const metadata = { title: '编辑页面' }

export default async function EditPagePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const page = await getPageById(id)
  if (!page) notFound()

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-6 font-serif text-2xl font-semibold">编辑页面</h1>
      <PageEditor
        mode="edit"
        pageId={page.id}
        initial={{
          title: page.title,
          slug: page.slug,
          content: page.content,
          status: page.status === 'archived' ? 'draft' : page.status,
        }}
      />
    </div>
  )
}
