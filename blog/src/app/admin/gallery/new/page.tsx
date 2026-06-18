import { AlbumForm } from '../album-form'

export const metadata = { title: '新建相册' }

export default function NewAlbumPage() {
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="mb-6 font-serif text-2xl font-semibold">新建相册</h1>
      <AlbumForm mode="create" />
    </div>
  )
}
