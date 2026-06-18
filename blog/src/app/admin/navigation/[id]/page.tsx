import { notFound } from 'next/navigation'
import { getNavItemById } from '@/lib/db/queries/navItems'
import { getPublishedPagesForSelect } from '@/lib/db/queries/pages'
import { NavItemEditor } from '../nav-item-editor'

export const metadata = { title: '编辑导航项' }

export default async function EditNavItemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [item, pages] = await Promise.all([getNavItemById(id), getPublishedPagesForSelect()])
  if (!item) notFound()

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-6 font-serif text-2xl font-semibold">编辑导航项</h1>
      <NavItemEditor
        mode="edit"
        itemId={item.id}
        pages={pages}
        initial={{
          label: item.label,
          type: item.type as 'page' | 'custom',
          href: item.href,
          pageId: item.pageId,
          sortOrder: item.sortOrder,
          isVisible: item.isVisible,
          openInNewTab: item.openInNewTab,
        }}
      />
    </div>
  )
}
