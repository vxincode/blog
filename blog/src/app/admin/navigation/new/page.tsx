import { getPublishedPagesForSelect } from '@/lib/db/queries/pages'
import { NavItemEditor } from '../nav-item-editor'

export const metadata = { title: '新增导航项' }

export default async function NewNavItemPage() {
  const pages = await getPublishedPagesForSelect()
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-6 font-serif text-2xl font-semibold">新增导航项</h1>
      <NavItemEditor mode="create" pages={pages} />
    </div>
  )
}
