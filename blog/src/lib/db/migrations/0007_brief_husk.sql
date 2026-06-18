DROP TABLE "installed_plugin" CASCADE;--> statement-breakpoint
DROP TABLE "installed_theme" CASCADE;--> statement-breakpoint
DROP TABLE "plugin_storage" CASCADE;--> statement-breakpoint
ALTER TABLE "site_setting" DROP COLUMN "active_theme";