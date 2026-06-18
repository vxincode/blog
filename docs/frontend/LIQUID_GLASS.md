# 液态玻璃（Liquid Glass）效果实现指南

> 基于 [liunian.js.org/posts/liquid-glass](https://liunian.js.org/posts/liquid-glass/) 的分析，整理苹果 WWDC 2025 推出的 Liquid Glass 效果在 Web 上的完整实现方案。
>
> 最后更新 2026-06-18

---

## 1. 效果概述

液态玻璃（Liquid Glass）是苹果 2025 年在 iOS 26 / macOS 26 推出的设计语言，核心视觉特征：

- **透镜折射感**：玻璃后方内容有轻微扭曲/放大，像透过真实玻璃看物体（区别于普通毛玻璃的纯模糊）
- **环境光融合**：半透明 + 模糊 + 饱和度/亮度增强，让玻璃"融入"背景而非简单叠加
- **边缘高光**：玻璃边缘有反光描边（specular highlight），模拟光线在玻璃表面的反射
- **深度层次**：玻璃元素浮于内容之上，带柔和投影

技术上分三个层次（由简到难、由近似到逼真）：

| 方案 | 核心 API | 效果 | 兼容性 | 性能 |
|------|---------|------|--------|------|
| **A. 纯 CSS backdrop-filter**（liunian.js.org 的做法） | `backdrop-filter: blur() saturate() brightness()` | 毛玻璃 + 调色，无折射 | 主流浏览器 | 好 |
| **B. SVG filter 折射**（更接近苹果原生） | `feGaussianBlur` + `feDisplacementMap` + `feSpecularLighting` | 有真实折射/扭曲 + 边缘高光 | Chrome/Firefox/Safari（Safari 需 18+） | 中等 |
| **C. 综合方案** | CSS + SVG + 边框/阴影组合 | 最接近苹果原生 | 同 B | 中等 |

---

## 2. 方案 A：纯 CSS backdrop-filter（liunian.js.org 采用）

这是该页面实际使用的方案。利用 Tailwind/原生 CSS 的 `backdrop-filter`，叠加饱和度与亮度调节，让模糊背景的色彩更"通透"。

### 2.1 核心代码

```css
.liquid-glass {
  /* 半透明背景：不能完全不透明，否则看不到背后内容 */
  background: rgba(255, 255, 255, 0.18);
  /* 关键：背景模糊 + 饱和度增强 + 亮度微调 */
  backdrop-filter: blur(20px) saturate(180%) brightness(1.05);
  -webkit-backdrop-filter: blur(20px) saturate(180%) brightness(1.05); /* Safari */
  /* 边缘高光：内阴影模拟玻璃边缘反光 */
  border: 1px solid rgba(255, 255, 255, 0.25);
  box-shadow:
    inset 0 1px 0 0 rgba(255, 255, 255, 0.4),   /* 顶部内高光 */
    inset 0 -1px 0 0 rgba(255, 255, 255, 0.1),  /* 底部内阴影 */
    0 8px 32px rgba(0, 0, 0, 0.12);             /* 外投影 */
  border-radius: 16px;
}

/* 暗色模式 */
@media (prefers-color-scheme: dark) {
  .liquid-glass {
    background: rgba(255, 255, 255, 0.08);
    border-color: rgba(255, 255, 255, 0.12);
  }
}
```

### 2.2 各属性的作用

| 属性 | 作用 | 调参建议 |
|------|------|---------|
| `blur(20px)` | 背景模糊（毛玻璃基础） | 8–30px，值越大越"磨砂"，但性能成本越高 |
| `saturate(180%)` | 提高饱和度，让玻璃后的色彩更鲜艳（玻璃会"吃掉"饱和度，需补偿） | 150–200% |
| `brightness(1.05)` | 轻微提亮，模拟光线透过玻璃 | 1.0–1.1 |
| `rgba 背景 0.18` | 半透明叠加层，决定"玻璃的色相" | 0.05–0.25 |
| `inset box-shadow` | 内阴影制造边缘高光（苹果液态玻璃的灵魂） | 顶部白色高光 + 底部暗边 |

### 2.3 性能与兼容

- **性能**：`backdrop-filter` 会触发 GPU 合成层，单个元素性能好；但页面**堆叠多个**大尺寸玻璃元素会显著掉帧。建议玻璃元素面积可控、数量 ≤ 3。
- **兼容**：Chrome 76+ / Firefox 103+ / Safari 9+（需 `-webkit-` 前缀）。iOS Safari 完整支持。
- **降级**：不支持时 `backdrop-filter` 失效，元素退化为半透明色块（仍可用，只是不模糊）。可加 `@supports not (backdrop-filter: blur(1px))` 给不透明背景兜底。

---

## 3. 方案 B：SVG filter 折射（更接近苹果原生）

CSS `backdrop-filter` 只能模糊，无法做"折射/扭曲"。苹果原生液态玻璃的标志是**玻璃后方内容会像透过水一样轻微扭曲**。这需要 SVG filter。

### 3.1 原理

用 `feTurbulence` 生成噪声纹理，再用 `feDisplacementMap` 把噪声作为"位移贴图"扭曲背景，配合 `feGaussianBlur` 模糊、`feSpecularLighting` 产生边缘高光。

### 3.2 SVG filter 定义

```html
<!-- 在页面放一个隐藏的 SVG，定义 filter（只需定义一次，全局复用） -->
<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <defs>
    <filter id="liquid-glass" x="-20%" y="-20%" width="140%" height="140%">
      <!-- 1. 高斯模糊背景 -->
      <feGaussianBlur in="SourceGraphic" stdDeviation="3" result="blur" />

      <!-- 2. 生成噪声（折射的"形状地图"） -->
      <feTurbulence
        type="fractalNoise"
        baseFrequency="0.008 0.008"
        numOctaves="2"
        seed="92"
        result="noise" />

      <!-- 3. 用噪声位移模糊后的图像，产生折射扭曲 -->
      <feDisplacementMap
        in="blur"
        in2="noise"
        scale="60"
        xChannelSelector="R"
        yChannelSelector="G"
        result="displaced" />

      <!-- 4. 镜面高光：给玻璃表面打光，产生边缘反光 -->
      <feSpecularLighting
        in="noise"
        surfaceScale="2"
        specularConstant="0.6"
        specularExponent="20"
        lighting-color="white"
        result="specular">
        <fePointLight x="-100" y="-100" z="200" />
      </feSpecularLighting>

      <!-- 5. 合成：扭曲后的图像 + 高光 -->
      <feComposite in="specular" in2="displaced" operator="in" result="lit" />
      <feMerge>
        <feMergeNode in="displaced" />
        <feMergeNode in="lit" />
      </feMerge>
    </filter>
  </defs>
</svg>
```

### 3.3 应用到元素

```css
.glass-refract {
  filter: url(#liquid-glass);
  background: rgba(255, 255, 255, 0.1);
  border-radius: 16px;
  border: 1px solid rgba(255, 255, 255, 0.2);
}
```

### 3.4 参数详解

| filter 子元素 | 作用 | 关键参数 |
|--------------|------|---------|
| `feGaussianBlur` | 基础模糊 | `stdDeviation`：3–6，太大会糊掉细节 |
| `feTurbulence` | 生成噪声 | `baseFrequency`：0.005–0.02，越小扭曲越平缓自然；`numOctaves`：2 足够 |
| `feDisplacementMap` | **折射核心** | `scale`：30–80，控制扭曲强度，苹果风格偏弱（30–50）；`in2` 指向噪声 |
| `feSpecularLighting` | 镜面高光 | `surfaceScale`：玻璃厚度感；`specularExponent`：高光锐度（20 偏锐）；`fePointLight`：光源位置决定高光落点 |

### 3.5 局限

- **无法过滤背景**：SVG `filter` 作用于元素自身及其子元素，**不能像 `backdrop-filter` 那样过滤元素背后的内容**。要做"透过玻璃看到扭曲背景"，需把背景内容放进该元素（或用 `backdrop-filter` 配合，见方案 C）。
- **Safari**：`feDisplacementMap` 在 Safari 18 前有渲染 bug，需降级。
- **性能**：`feTurbulence` + `feDisplacementMap` 计算密集，大尺寸元素会卡，适合小面积组件（按钮、卡片、工具栏）。

---

## 4. 方案 C：综合方案（推荐生产使用）

把 CSS `backdrop-filter`（处理背景模糊）和 SVG（处理折射+高光）结合，最接近苹果原生效果，且各自承担最擅长的部分。

### 4.1 组合策略

```html
<!-- SVG filter（方案 B 的定义） -->
<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <defs>
    <filter id="liquid-glass">
      <!-- feTurbulence + feDisplacementMap（折射） -->
      <feTurbulence type="fractalNoise" baseFrequency="0.01" numOctaves="2" result="noise" />
      <feDisplacementMap in="SourceGraphic" in2="noise" scale="40" result="displaced" />
      <feSpecularLighting in="noise" surfaceScale="2" specularConstant="0.6"
                          specularExponent="20" lighting-color="white" result="spec">
        <fePointLight x="-50" y="-50" z="200" />
      </feSpecularLighting>
      <feComposite in="spec" in2="displaced" operator="in" result="lit" />
      <feMerge>
        <feMergeNode in="displaced" />
        <feMergeNode in="lit" />
      </feMerge>
    </filter>
  </defs>
</svg>

<!-- 玻璃元素：backdrop-filter 处理背景，SVG filter 处理边框高光层 -->
<div class="liquid-glass-combo">
  <div class="liquid-glass__highlight"></div> <!-- 边框高光层（应用 SVG filter） -->
  内容
</div>
```

```css
.liquid-glass-combo {
  position: relative;
  background: rgba(255, 255, 255, 0.12);
  /* 背景模糊 + 调色（方案 A） */
  backdrop-filter: blur(16px) saturate(180%);
  -webkit-backdrop-filter: blur(16px) saturate(180%);
  border-radius: 16px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.12);
  overflow: hidden;
}

/* 边框高光层：仅这个层应用 SVG 折射，避免大面积 SVG 计算成本 */
.liquid-glass__highlight {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  /* SVG filter 只作用于这个薄边框层（面积小、性能好） */
  filter: url(#liquid-glass);
  background: linear-gradient(
    135deg,
    rgba(255, 255, 255, 0.5) 0%,
    rgba(255, 255, 255, 0) 30%,
    rgba(255, 255, 255, 0) 70%,
    rgba(255, 255, 255, 0.3) 100%
  );
}
```

**核心思路**：`backdrop-filter` 搞定背景模糊（大区域、CSS 性能好）；SVG filter 只作用于一个**薄薄的边框高光层**（小区域、避开大面积 SVG 计算成本）。两者叠加 = 模糊背景 + 折射高光边缘，性能与效果兼顾。

---

## 5. 关键参数调参速查

### 5.1 不同"玻璃质感"

| 想要的效果 | 调整 |
|-----------|------|
| 更"水润"（强折射） | `feDisplacementMap scale` ↑（60–80） |
| 更"磨砂"（强模糊弱折射） | `blur` ↑、`scale` ↓（20–30） |
| 更"通透"（饱和度高） | `saturate(200%)`、背景透明度 ↑（0.1） |
| 更"厚重"（雾感） | 背景透明度 ↑（0.25）、`brightness(0.95)` |
| 更强边缘反光 | `feSpecularLighting specularConstant` ↑（0.8）、`specularExponent` ↓（10，高光更散） |

### 5.2 性能红线

- `backdrop-filter` 元素：页面同时 ≤ 3 个，单元素面积 < 视口 50%
- SVG filter + `feTurbulence`：面积 < 200×200px（用方案 C 的薄边框层规避）
- `blur` 值：≤ 30px（再大手机端明显掉帧）
- 给玻璃元素加 `will-change: backdrop-filter` 或 `contain: paint` 提示浏览器优化

---

## 6. 兼容性与降级

```css
.liquid-glass {
  background: rgba(255, 255, 255, 0.7); /* 降级：不透明背景 */
}

@supports (backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)) {
  .liquid-glass {
    background: rgba(255, 255, 255, 0.18);
    backdrop-filter: blur(20px) saturate(180%);
    -webkit-backdrop-filter: blur(20px) saturate(180%);
  }
}

/* SVG 折射：渐进增强，不支持就只有 backdrop-filter 的毛玻璃 */
@supports (filter: url(#x)) {
  .liquid-glass__highlight {
    filter: url(#liquid-glass);
  }
}
```

| 浏览器 | backdrop-filter | SVG displacement | 结论 |
|--------|:-:|:-:|------|
| Chrome / Edge 76+ | ✅ | ✅ | 完整支持 |
| Firefox 103+ | ✅ | ✅ | 完整支持 |
| Safari 18+ | ✅ | ✅ | 完整支持 |
| Safari 9–17 | ✅(-webkit-) | ⚠️（有 bug） | 毛玻璃可用，折射降级 |
| 老/IE | ❌ | ❌ | 降级为半透明色块 |

---

## 7. 完整可运行示例

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>液态玻璃示例</title>
<style>
  body {
    margin: 0;
    min-height: 100vh;
    /* 背景放鲜艳的图/渐变，才能看出玻璃效果 */
    background:
      radial-gradient(circle at 20% 30%, #ff6b6b 0%, transparent 40%),
      radial-gradient(circle at 80% 70%, #4ecdc4 0%, transparent 40%),
      linear-gradient(135deg, #667eea, #764ba2);
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: system-ui;
  }

  .liquid-glass {
    padding: 2rem 3rem;
    border-radius: 20px;
    background: rgba(255, 255, 255, 0.15);
    backdrop-filter: blur(20px) saturate(180%) brightness(1.05);
    -webkit-backdrop-filter: blur(20px) saturate(180%) brightness(1.05);
    border: 1px solid rgba(255, 255, 255, 0.25);
    box-shadow:
      inset 0 1px 0 0 rgba(255, 255, 255, 0.4),
      0 8px 32px rgba(0, 0, 0, 0.15);
    color: white;
    font-size: 1.25rem;
    text-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
  }
</style>
</head>
<body>
  <div class="liquid-glass">液态玻璃效果</div>
</body>
</html>
```

---

## 8. 参考资源

- 原文（liunian.js.org）：https://liunian.js.org/posts/liquid-glass/
- Apple Human Interface Guidelines - Liquid Glass：https://developer.apple.com/design/human-interface-guidelines/materials
- backdrop-filter MDN：https://developer.mozilla.org/docs/Web/CSS/backdrop-filter
- SVG Filter 教程（feDisplacementMap）：https://developer.mozilla.org/docs/Web/SVG/Element/feDisplacementMap
- CSS Tricks - Glassmorphism：https://css-tricks.com/glassmorphism-why-and-how/

---

*文档版本：v1.0 · 最后更新 2026-06-18*
