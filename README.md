# 理解 Web 世界：从一次投票到网络与音视频

一场 55 分钟的社团分享幻灯片，用 Vite 拆分维护，零 UI 框架。

- **设计**：DevTools on Paper —— 纸色底，顶部一条细地址栏随每页变，底部进度条按章节换色。
- **规格**：1920×1080 固定舞台，整体等比缩放，任何屏幕都不重排内容。
- **页数**：内容重做中，当前只有占位页；幻灯片清单见 `src/slides/index.js`。
- **讲稿**：`speaker-notes.md`（由 `npm run notes` 生成）。
- **语气**：幻灯片只放标题、术语、结构，不放句子；解说全在讲稿里。
- **动效**：只保留有信息量的几种——打字机（终端）、逐行日志（控制台）、填充（柱状图/内存条）、SVG 连线生长 + 数据包沿线跑（架构图）、分步揭示（按 `→` 逐步展开同一页）；普通元素只淡入不位移。
- **线与点的时序**：每条线有自己的 `--d`（开始画的时刻）。线画 0.6s；数据包在 `--d + 0.6s` 这一刻出现并出发——线画完点才走，之前不可见，不会停在原点露出来。分步切换时，`.step-only` 的包随线一起淡出（SMIL 同时 `endElement`），`.step-show` 的累积保留继续循环。`scripts/qa-timing.mjs` 会逐帧采样验证这两条规则。
- **分步页**：18 / 23 / 24 / 25 / 26 / 30 / 31 / 32 / 34 / 35 这 10 页带 `.step-show` 元素（按播放顺序：内存清零、端口、默认端口、局域网、DNS、负载均衡、微服务、CDN、点播、实时通话）。进场直接是第 1 步，按 `→` 推进，推完才翻页；`←` 回退步骤。右上角的圆角标签显示当前在第几步。

## 快速开始

```bash
npm install
npm run dev        # http://127.0.0.1:5173
npm run build      # 产物在 dist/
npm run preview    # 预览生产构建
```

## 操作

| 按键 | 作用 |
| --- | --- |
| `→` `↓` `空格` `PageDown` | 下一页（分步页先推进步骤） |
| `←` `↑` `PageUp` | 上一页（分步页先后退步骤） |
| `Home` / `End` | 首页 / 末页 |
| `O` | 总览（缩略图网格，点击跳页） |
| `N` | 打开 / 关闭讲稿面板 |
| `F` | 全屏 |
| `?` | 快捷键说明 |
| `Esc` | 关闭面板 |

触屏左右滑动翻页，滚轮也可翻页。地址 `#24` 可直接跳到第 24 页。

## 目录结构

```
index.html              页面骨架 + 浏览器外控件（不在舞台内）
public/
styles/
  base.css              固定的 16:9 舞台基础样式（viewport-base.css 原样收录）
  theme.css             颜色 / 字体 / 动效变量，改这里=换整套外观
  components.css        内容组件（标题、卡片、终端、梗图…）+ 舞台外 chrome（顶栏/进度条/控件）
  layouts.css           少量跨页复用的版式
  overview.css          总览模式
src/
  main.js               入口：加载样式、挂载幻灯片、暴露事件桥
  core/deck.js          翻页 / 缩放 / 顶栏进度同步 / 讲稿 / 总览 / 触屏 / 滚轮
  slides/_helpers.js    eyebrow、日志行等公共片段
  slides/_templates.js  标准页、章节页、大陈述页、梗图页模板
  slides/NN-*.js        每页一个文件，顺序见 index.js
  slides/index.js       页码顺序 = 播放顺序
  assets/memes/         梗图素材（来源清单见 meme-search-list.md）
scripts/
  qa-shots.mjs          逐页截图到 qa-shots/（需要 playwright）
  qa-steps.mjs          分步页每一步各截一张到 qa-shots/steps/
  qa-timing.mjs         逐帧采样架构图，验证"线画完点才走 / step-only 线消失点也停"
  qa-contrast.mjs       逐页测最小字号文本的 WCAG 对比度
  qa-devices.mjs        手机 / 平板 / 小屏的固定舞台检查
  export-notes.mjs      从运行中的页面抽讲稿，生成 speaker-notes.md
meme-search-list.md     梗图检索清单与来源
speaker-notes.md        讲稿本（生成物）
```

## 改内容

- **改某一页**：只动 `src/slides/NN-*.js`。每页导出 `{ title, accent, html, notes }`。
- **调顺序 / 增删**：改 `src/slides/index.js`。页码占位 `{{page}} / {{total}}` 会自动替换。
- **换配色**：改 `styles/theme.css` 顶部的 `:root` 变量。章节色由 `slide.dataset.accent` 决定
  （`tab` 蓝 / `req` 橙 / `ok` 绿 / `link` 蓝 / `warn` 琥珀）。
- **换字体**：改 `index.html` 里的 Google Fonts 链接和 `--font-display` / `--font-mono`。

## QA

```bash
npx playwright install chromium   # 首次
npm run qa                         # 逐页全量截图到 qa-shots/，会校验页码是否对齐
node scripts/qa-steps.mjs          # 分步页每一步截图到 qa-shots/steps/
node scripts/qa-timing.mjs         # 架构图线/点时序检查（约 1 分钟）
node scripts/qa-contrast.mjs       # 对比度：正文 ≥ 4.5:1，≥24px 大字 ≥ 3:1
npm run qa:devices                 # 检查多设备下舞台是否始终 16:9
npm run notes                      # 重新生成 speaker-notes.md（需 dev 服务器在跑）
```

## 已知约定

- 幻灯片内容区不允许滚动：超出就拆页或删字，而不是缩小字号。
- 梗图版权归属原发布者，本仓库仅作现场演示引用；对外发布前请确认来源（见 `meme-search-list.md` 的清单）。
