import type { NextConfig } from "next";

const appUrl = process.env.APP_URL ?? "http://localhost:3000";

const nextConfig: NextConfig = {
  // 输出 standalone 产物，供 Docker 多阶段构建使用（体积小）
  output: "standalone",
  images: {
    // 允许本地 /uploads 与配置的 APP_URL 域走 next/image 优化
    remotePatterns: [
      { protocol: "http", hostname: "localhost" },
      { protocol: "https", hostname: new URL(appUrl).hostname },
    ],
  },
};

export default nextConfig;
