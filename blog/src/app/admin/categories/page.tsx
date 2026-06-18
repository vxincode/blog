import { getCategories } from '@/lib/db/queries/categories'
import { getTags } from '@/lib/db/queries/tags'
import { CategoryForm, TagForm } from './forms'
import { DeleteButton } from './delete-button'
import { createCategory, createTag, deleteCategory, deleteTag } from '@/lib/actions/taxonomy'

export const metadata = { title: '分类与标签' }

export default async function AdminCategoriesPage() {
  const [categories, tags] = await Promise.all([getCategories(), getTags()])

  return (
    <div>
      <h1 className="mb-6 font-serif text-2xl font-semibold">分类与标签</h1>

      <div className="grid gap-8 lg:grid-cols-2">
        {/* 分类 */}
        <section>
          <h2 className="mb-4 text-lg font-medium">分类（{categories.length}）</h2>
          <CategoryForm action={createCategory} />

          {categories.length > 0 && (
            <ul className="mt-4 space-y-1">
              {categories.map((c) => (
                <li key={c.id} className="flex items-center justify-between rounded-md border border-border px-3 py-2">
                  <div className="min-w-0">
                    <span className="font-medium">{c.name}</span>
                    {c.description && <p className="truncate text-xs text-muted-foreground">{c.description}</p>}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>{c.count} 篇</span>
                    <DeleteButton id={c.id} name={c.name} action={deleteCategory} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* 标签 */}
        <section>
          <h2 className="mb-4 text-lg font-medium">标签（{tags.length}）</h2>
          <TagForm action={createTag} />

          {tags.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {tags.map((t) => (
                <span key={t.id} className="group flex items-center gap-1 rounded-md bg-muted px-2 py-1 text-xs">
                  #{t.name}
                  {t.count > 0 && <span className="text-muted-foreground">({t.count})</span>}
                  <DeleteButton id={t.id} name={t.name} action={deleteTag} small />
                </span>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
