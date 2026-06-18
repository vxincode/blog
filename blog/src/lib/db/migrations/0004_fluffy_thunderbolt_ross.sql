CREATE TABLE "installed_plugin" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(80) NOT NULL,
	"version" varchar(40) NOT NULL,
	"dir_name" varchar(120) NOT NULL,
	"entry" varchar(200) NOT NULL,
	"display_name" varchar(80),
	"manifest" jsonb,
	"signed" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "installed_plugin_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "installed_theme" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"theme_id" varchar(50) NOT NULL,
	"name" varchar(60) NOT NULL,
	"description" text,
	"swatch" jsonb NOT NULL,
	"light" jsonb NOT NULL,
	"dark" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "installed_theme_theme_id_unique" UNIQUE("theme_id")
);
--> statement-breakpoint
-- logo_url 已由之前的 db:push 应用到 site_setting，此处跳过该列以保持迁移幂等