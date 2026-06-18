-- 默认主题改为黑白 mono；把历史 inkstone 激活值迁移到 mono（inkstone 已移出内置，改为仅导入）
UPDATE "site_setting" SET "active_theme" = 'mono' WHERE "active_theme" = 'inkstone';--> statement-breakpoint
ALTER TABLE "site_setting" ALTER COLUMN "active_theme" SET DEFAULT 'mono';--> statement-breakpoint
ALTER TABLE "installed_theme" ADD COLUMN "min_app_version" varchar(40);--> statement-breakpoint
ALTER TABLE "installed_theme" ADD COLUMN "max_app_version" varchar(40);