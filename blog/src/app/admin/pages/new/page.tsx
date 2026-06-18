import { PageEditor } from '../page-editor'

export const metadata = { title: '新建页面' }

export default function NewPagePage() {
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-6 font-serif text-2xl font-semibold">新建页面</h1>
      <PageEditor mode="create" />
    </div>
  )
}
