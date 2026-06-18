# 多阶段构建：构建用全镜像，运行用精简
FROM oven/bun:1 AS base
WORKDIR /app

# 安装依赖（利用层缓存）
COPY package.json bun.lock* ./
RUN bun install --frozen-lockfile

# 复制源码并构建
COPY . .

# next build 会预渲染 ISR 页面、执行 generateStaticParams，期间需要连数据库。
# 通过构建参数注入 DATABASE_URL（指向已迁移的 postgres），让构建期查询返回空结果即可正常完成。
# 构建时用 --network 指向 compose 网络、--build-arg DATABASE_URL=... 传入。
ARG DATABASE_URL
ENV DATABASE_URL=$DATABASE_URL
RUN bun run build

# ---- 运行阶段 ----
FROM oven/bun:1-slim AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# 复制 standalone 产物
COPY --from=base /app/.next/standalone ./
COPY --from=base /app/.next/static ./.next/static
COPY --from=base /app/public ./public

# sharp 的原生二进制（@img/sharp-*-x64）不在 Next standalone 追踪范围内，
# 必须手动带入运行镜像，否则上传图片时 import sharp 报 "Could not load the 'sharp' module"
COPY --from=base /app/node_modules/sharp ./node_modules/sharp
COPY --from=base /app/node_modules/@img ./node_modules/@img

# Shiki 语法高亮：grammar/theme 的 JSON 数据文件在 Next standalone 追踪之外，
# 手动带入，否则运行时高亮代码块会因找不到语言定义而回退为无高亮
COPY --from=base /app/node_modules/shiki ./node_modules/shiki
COPY --from=base /app/node_modules/@shikijs ./node_modules/@shikijs

# 数据卷挂载点（上传图片）
RUN mkdir -p /app/data/uploads
VOLUME ["/app/data/uploads"]

EXPOSE 3000

# standalone server.js 由 Node/Bun 运行
CMD ["bun", "run", "server.js"]
