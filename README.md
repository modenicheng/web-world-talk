# 理解 Web 世界：从一次投票到网络与音视频

一场 55 分钟的社团分享讲座。本仓库根目录放**讲稿与大纲**，`web/` 是**幻灯片前端**（Vite + TypeScript，零 UI 框架）。

## 根目录（讲稿 / 资料）

| 文件 | 内容 |
| --- | --- |
| `report-outline.md` | 讲座大纲（七幕结构、时间分配、案例边界） |
| `speaker-notes.md` | 旧 deck 导出的逐页讲稿本（重做时可参考） |
| `《理解 Web 世界：从一次投票到网络与音视频》完整逐字稿.md` | 完整逐字稿 |
| `meme-search-list.md` | 梗图检索清单与来源 |
| `assets/` | 梗图原图素材（版权归属原发布者，仅现场演示引用） |

## web/（幻灯片前端）

- **技术栈**：Vite 6 + TypeScript 5（strict），无框架、无运行时依赖；包管理器 **pnpm**（`packageManager` 字段钉住版本）。
- **舞台**：1920×1080 固定 16:9，整体等比缩放，任何屏幕不重排。
- **页面**：`web/src/slides/` 每页一个 `.ts` 模块，导出 `Slide` 对象；顺序 = `index.ts` 里的登记顺序。当前为占位页，内容重做中。
- **样式**：`web/styles/deck.css` 仅保留引擎运转必需的功能性规则（缩放/显隐/总览网格）；**视觉与主题已全部清零，等风格重做**（旧 DevTools-on-Paper 样式与初版深色主题都已删除，git 历史可查）。
- **讲稿**：每页 `notes` 字段，`N` 键面板显示。

### 快速开始

```bash
cd web
pnpm install
pnpm dev          # http://127.0.0.1:5173
pnpm build        # 先 tsc --noEmit 再 vite build，产物在 web/dist/
pnpm typecheck    # 仅类型检查
```

### 操作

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

### 目录结构

```
web/
  index.html              页面骨架 + 舞台外控件
  vite.config.ts          Vite 配置（base ./，端口 5173）
  tsconfig.json           TS strict 配置
  styles/deck.css         全部样式（变量在 :root，改这里换外观）
  src/
    main.ts               入口：加载样式、挂载 deck、暴露 window.__deck
    core/deck.ts          翻页 / 缩放 / 顶栏进度同步 / 讲稿 / 总览 / 触屏 / 滚轮
    core/types.ts         Slide / DeckApi 等共享类型
    slides/index.ts       页码顺序 = 播放顺序
    slides/_helpers.ts    eyebrow、日志行、梗图片段
    slides/_templates.ts  标准页、章节页、大陈述页、梗图页模板
    slides/NN-*.ts        每页一个文件（重做时新建）
    assets/memes/         打包进产物的梗图
```

### 改内容

- **加一页**：新建 `web/src/slides/NN-xxx.ts`，导出 `Slide`（类型在 `core/types.ts`），到 `index.ts` 登记。
- **做风格**：`web/styles/deck.css` 目前只有功能性规则；视觉（配色/字体/组件外观）从这里从头做。
- **换字体**：在 `web/index.html` 加字体链接，再在 `deck.css` 里定义 `font-family`。

## 旧版说明

2026-12-05 重构：前端整体移入 `web/`、迁移到 TypeScript、包管理器换 pnpm；旧样式（DevTools on Paper）与 QA 截图脚本已弃用删除，需要时从 git 历史（`4268855` 基线）找回。幻灯片内容清空重做中，旧页面模块同样在 git 历史里。
