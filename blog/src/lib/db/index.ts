import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from './schema'

// 全局单例，避免开发期热重载时重复创建连接
const globalForDb = globalThis as unknown as { dbClient?: ReturnType<typeof postgres> }

const dbClient =
  globalForDb.dbClient ??
  postgres(process.env.DATABASE_URL!, {
    // 自托管常驻进程，可多连接
    max: 10,
    idle_timeout: 20,
    connect_timeout: 10,
  })

if (process.env.NODE_ENV !== 'production') globalForDb.dbClient = dbClient

export const db = drizzle(dbClient, { schema })
export { schema }
