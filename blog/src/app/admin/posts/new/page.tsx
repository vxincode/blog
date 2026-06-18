import { PostEditor } from '../post-editor'

export const metadata = { title: '写文章' }

export default function NewPostPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-6 font-serif text-2xl font-semibold">写新文章</h1>
      <PostEditor mode="create" />
    </div>
  )
}
