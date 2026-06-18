import {
  pgTable,
  uuid,
  text,
  timestamp,
  integer,
  boolean,
  varchar,
  jsonb,
  pgEnum,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core'

// ==================== 用户与会话 ====================

export const users = pgTable('user', {
  id: uuid('id').defaultRandom().primaryKey(),
  username: varchar('username', { length: 50 }).notNull().unique(),
  email: varchar('email', { length: 100 }).notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  name: varchar('name', { length: 100 }),
  avatar: text('avatar'),
  bio: text('bio'),
  role: varchar('role', { length: 20 }).default('admin').notNull(),
  emailVerifiedAt: timestamp('email_verified_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export const sessions = pgTable(
  'session',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    token: varchar('token', { length: 64 }).notNull().unique(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    tokenIdx: uniqueIndex('session_token_idx').on(t.token),
    userIdx: index('session_user_idx').on(t.userId),
  }),
)

export const passwordResets = pgTable('password_reset', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  token: varchar('token', { length: 64 }).notNull().unique(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  usedAt: timestamp('used_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

// ==================== 枚举 ====================

export const postStatusEnum = pgEnum('post_status', ['draft', 'published', 'archived'])
export const moderationStatusEnum = pgEnum('moderation_status', ['pending', 'approved', 'rejected'])

// ==================== 内容：日记 ====================

export const posts = pgTable(
  'post',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    title: varchar('title', { length: 200 }).notNull(),
    slug: varchar('slug', { length: 200 }).notNull().unique(),
    excerpt: text('excerpt'),
    content: text('content').notNull(),
    coverImage: text('cover_image'),
    status: postStatusEnum('status').default('draft').notNull(),
    isPinned: boolean('is_pinned').default(false).notNull(),
    viewCount: integer('view_count').default(0).notNull(),
    // SEO 字段
    seoTitle: varchar('seo_title', { length: 200 }),
    seoDescription: varchar('seo_description', { length: 300 }),
    canonicalUrl: text('canonical_url'),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    statusIdx: index('post_status_idx').on(t.status),
    publishedIdx: index('post_published_idx').on(t.publishedAt),
    slugIdx: uniqueIndex('post_slug_idx').on(t.slug),
  }),
)

// ==================== 分类与标签 ====================

export const categories = pgTable('category', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: varchar('name', { length: 50 }).notNull(),
  slug: varchar('slug', { length: 50 }).notNull().unique(),
  description: text('description'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export const tags = pgTable('tag', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: varchar('name', { length: 50 }).notNull(),
  slug: varchar('slug', { length: 50 }).notNull().unique(),
})

export const postCategories = pgTable(
  'post_category',
  {
    postId: uuid('post_id')
      .notNull()
      .references(() => posts.id, { onDelete: 'cascade' }),
    categoryId: uuid('category_id')
      .notNull()
      .references(() => categories.id, { onDelete: 'cascade' }),
  },
  (t) => ({ pk: uniqueIndex('post_category_pk').on(t.postId, t.categoryId) }),
)

export const postTags = pgTable(
  'post_tag',
  {
    postId: uuid('post_id')
      .notNull()
      .references(() => posts.id, { onDelete: 'cascade' }),
    tagId: uuid('tag_id')
      .notNull()
      .references(() => tags.id, { onDelete: 'cascade' }),
  },
  (t) => ({ pk: uniqueIndex('post_tag_pk').on(t.postId, t.tagId) }),
)

// ==================== 相册 ====================

export const albums = pgTable('album', {
  id: uuid('id').defaultRandom().primaryKey(),
  title: varchar('title', { length: 200 }).notNull(),
  description: text('description'),
  coverPhotoId: uuid('cover_photo_id'),
  status: postStatusEnum('status').default('draft').notNull(),
  publishedAt: timestamp('published_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
})

export const photos = pgTable(
  'photo',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    albumId: uuid('album_id')
      .notNull()
      .references(() => albums.id, { onDelete: 'cascade' }),
    url: text('url').notNull(),
    thumbnailUrl: text('thumbnail_url'),
    width: integer('width'),
    height: integer('height'),
    caption: text('caption'),
    sortOrder: integer('sort_order').default(0).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({ albumIdx: index('photo_album_idx').on(t.albumId) }),
)

// ==================== 自定义页面 ====================

export const pages = pgTable('page', {
  id: uuid('id').defaultRandom().primaryKey(),
  title: varchar('title', { length: 200 }).notNull(),
  slug: varchar('slug', { length: 200 }).notNull().unique(),
  content: text('content').notNull(),
  status: postStatusEnum('status').default('draft').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
})

// ==================== 导航菜单项 ====================
// 与页面解耦：导航项可关联内部页面（type=page），也可指向任意自定义链接（type=custom）

export const navItems = pgTable('nav_item', {
  id: uuid('id').defaultRandom().primaryKey(),
  label: varchar('label', { length: 50 }).notNull(),
  // type=custom 时必填：站内路径（/articles）或外链（https://github.com/...）
  href: varchar('href', { length: 255 }),
  // type=page 时必填：关联到 pages 表
  pageId: uuid('page_id').references(() => pages.id, { onDelete: 'cascade' }),
  // 'page' = 关联内部页面；'custom' = 自定义链接
  type: varchar('type', { length: 10 }).default('custom').notNull(),
  sortOrder: integer('sort_order').default(0).notNull(),
  isVisible: boolean('is_visible').default(true).notNull(),
  openInNewTab: boolean('open_in_new_tab').default(false).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
})

// ==================== 瞬间（说说/短记录）====================

export const moments = pgTable(
  'moment',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    content: text('content').notNull(),
    // 0-9 张配图，URL 数组
    images: jsonb('images'),
    // 心情/标签（可选，轻量，非结构化）
    mood: varchar('mood', { length: 50 }),
    status: postStatusEnum('status').default('published').notNull(),
    publishedAt: timestamp('published_at', { withTimezone: true }).defaultNow().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    publishedIdx: index('moment_published_idx').on(t.publishedAt),
  }),
)

// ==================== 互动：留言 ====================

export const guestbookMessages = pgTable(
  'guestbook_message',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    nickname: varchar('nickname', { length: 50 }).notNull(),
    email: varchar('email', { length: 100 }),
    content: text('content').notNull(),
    status: moderationStatusEnum('status').default('pending').notNull(),
    ipHash: varchar('ip_hash', { length: 64 }),
    userAgent: text('user_agent'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    statusIdx: index('guestbook_status_idx').on(t.status),
    createdIdx: index('guestbook_created_idx').on(t.createdAt),
  }),
)

// ==================== 互动：文章评论（嵌套） ====================

export const comments = pgTable(
  'comment',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    // 外键级联：删文章时一并删除其下评论，避免孤儿评论
    postId: uuid('post_id')
      .notNull()
      .references(() => posts.id, { onDelete: 'cascade' }),
    parentId: uuid('parent_id'),
    nickname: varchar('nickname', { length: 50 }).notNull(),
    email: varchar('email', { length: 100 }),
    content: text('content').notNull(),
    status: moderationStatusEnum('status').default('pending').notNull(),
    isAdmin: boolean('is_admin').default(false).notNull(),
    ipHash: varchar('ip_hash', { length: 64 }),
    userAgent: text('user_agent'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({
    postIdx: index('comment_post_idx').on(t.postId),
    parentIdx: index('comment_parent_idx').on(t.parentId),
    statusIdx: index('comment_status_idx').on(t.status),
  }),
)

// ==================== 互动：友邻 ====================

export const friends = pgTable('friend', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: varchar('name', { length: 100 }).notNull(),
  url: text('url').notNull(),
  avatar: text('avatar'),
  description: text('description'),
  sortOrder: integer('sort_order').default(0).notNull(),
  isVisible: boolean('is_visible').default(true).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export const friendRequests = pgTable('friend_request', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: varchar('name', { length: 100 }).notNull(),
  url: text('url').notNull(),
  avatar: text('avatar'),
  description: text('description'),
  email: varchar('email', { length: 100 }),
  status: moderationStatusEnum('status').default('pending').notNull(),
  ipHash: varchar('ip_hash', { length: 64 }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

// ==================== 站点设置（单行表）====================

export const siteSettings = pgTable('site_setting', {
  id: integer('id').primaryKey().default(1),
  siteName: varchar('site_name', { length: 100 }).notNull(),
  siteDescription: text('site_description'),
  authorName: varchar('author_name', { length: 100 }),
  authorBio: text('author_bio'),
  authorAvatar: text('author_avatar'),
  socialLinks: jsonb('social_links'),
  footerText: text('footer_text'),
  seoKeywords: text('seo_keywords'),
  logoUrl: text('logo_url'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
})

