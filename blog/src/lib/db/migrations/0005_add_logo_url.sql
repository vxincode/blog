-- 补建 site_setting.logo_url。
-- 历史背景：0004 生成时手动跳过了该列（假定已由 db:push 落库），
-- 导致全新数据库（本地 Docker 或生产 compose up）缺少该列，
-- 触发 42703 "column logo_url does not exist"。本迁移补齐，保证幂等可用。
ALTER TABLE "site_setting" ADD COLUMN "logo_url" text;
