import { getFriends } from '@/lib/db/queries/friends'
import { FriendForm } from './friend-form'
import Image from 'next/image'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: '友邻', description: '友情链接。' }
export const revalidate = 3600

export default async function FriendsPage() {
  const friends = await getFriends()

  return (
    <div className="space-y-8">
      <h1 className="font-serif text-3xl font-semibold">友邻</h1>

      {friends.length === 0 ? (
        <p className="text-muted-foreground">还没有友邻站点。</p>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {friends.map((f) => (
            <li key={f.id}>
              <a
                href={f.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-3 rounded-lg border border-border p-4 transition-colors hover:border-primary"
              >
                {f.avatar ? (
                  // 友邻头像是任意外链，unoptimized 绕过 next/image 的域名白名单
                  <Image
                    src={f.avatar}
                    alt={f.name}
                    width={40}
                    height={40}
                    unoptimized
                    className="size-10 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex size-10 items-center justify-center rounded-full bg-muted text-sm font-medium">
                    {f.name.slice(0, 1)}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="font-medium">{f.name}</p>
                  {f.description && (
                    <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">{f.description}</p>
                  )}
                  <p className="mt-1 truncate text-xs text-muted-foreground">{f.url}</p>
                </div>
              </a>
            </li>
          ))}
        </ul>
      )}

      {/* 申请表单 */}
      <div className="w-full border-t border-border pt-8">
        <h2 className="mb-4 text-lg font-medium">申请加入友邻</h2>
        <FriendForm />
      </div>
    </div>
  )
}
