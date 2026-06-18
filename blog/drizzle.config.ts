import { defineConfig } from 'drizzle-kit'
import { config } from 'dotenv'

// 同时读取 .env 与 .env.local（开发期变量在 .env.local）
config({ path: '.env' })
config({ path: '.env.local', override: true })

export default defineConfig({
  schema: './src/lib/db/schema.ts',
  out: './src/lib/db/migrations',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
  verbose: true,
  strict: true,
})
