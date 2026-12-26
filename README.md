# UNBOUND · 苍穹破界 — 自由主题 3D 个人网站

以 **「苍穹破界 · 极光星海」** 为美学核心打造的沉浸式 3D 个人网站。采用 **React 19 + TypeScript + Vite + Three.js (R3F) + GSAP + Lenis + Tailwind CSS v4** 构建，零外部脆弱音视频依赖，开箱即用，修改一个配置文件即可完成 100% 个性化定制。

## 核心亮点

- **自定义 GLSL 苍穹极光宇宙**：深空靛蓝 → 翠青极光 → 电紫星云 → 破晓鎏金，随页面滚动进度平滑演化色温，并与鼠标视差及氛围音乐低频能量同频呼吸。
- **8,000+ GPU 星尘流场 &「破界之翼·流体棱镜」**：100% 程序化菲涅尔彩虹色散玻璃着色器，零外部 HDRI 贴图依赖，内置 WebGL 上下文丢失监测与 2D 极光优雅降级方案。
- **电影级自由宣言与 3D 作品集画廊**：GSAP ScrollTrigger 驱动逐行点亮自由宣言、维度微光玻璃卡片、分类筛选、3D 透视倾斜画廊卡片与沉浸详情弹窗。
- **御风绘星 3D 粒子交互画布**：支持鼠标/触控实时绘制发光星轨，一键变形为「自由之翼 / 星海漩涡 / 破界星环 / 旷野流体」4 种数学阵型、4 套极光配色、超新星爆发释放与一键导出超清 PNG 星图。
- **零外链 Web Audio 氛围声景台**：浏览器端实时合成 3 首自由主题声景乐章（`Aurora Drift` / `Dawn Horizon` / `Solar Wind`），配备 32 频段实时频谱光波与全局悬浮迷你控制器。
- **星际漂流留言板 & 中英双语切换**：内置默认精选回响并支持 `localStorage` 持久化发布新留言、色系筛选与粒子礼花爆发；顶部一键丝滑切换中/英文。

## 本地运行

> Windows PowerShell 若限制 `npm.ps1`，请使用 `npm.cmd` / `npx.cmd`。

```bash
cd d:\Antigravity\个人\freedom-site
npm.cmd install
npm.cmd run dev
```

浏览器打开 `http://localhost:5178` 即可预览。

## 生产构建与部署

```bash
npm.cmd run typecheck
npm.cmd run build
```

构建产物位于 `dist/` 目录，可直接部署到 **Vercel**、**Netlify**、**Cloudflare Pages** 或 **GitHub Pages**。

## 一键定制你的个人资料

全部文案、身份、邮箱、社交链接、作品集、曲目名与初始留言均集中管理在：

- [`src/config/site.ts`](./src/config/site.ts)

替换作品封面图时，只需将图片放入 `public/images/` 并更新 `siteConfig.projects.items[i].coverImage` 即可。
