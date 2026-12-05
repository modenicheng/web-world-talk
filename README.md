# 理解 Web 世界：从一次投票到网络与音视频

一场 60 分钟的社团分享：55 分钟主讲、5 分钟问答。网页幻灯片共 37 页：35 页主讲、1 页问答、1 页参考资料。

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
- **页面**：由[页序入口](web/src/slides/index.ts)组合各章模块。改某一幕时直接编辑该幕，不需要动播放器或其他幕。
- **样式**：[共享样式](web/styles/deck.css)维护母版、字号、语义色和通用图元；[架构样式](web/styles/architecture.css)和各章专用样式独立维护。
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
| `O` | 按标题浏览与跳页 |
| `N` | 打开 / 关闭讲稿面板 |
| `F` | 全屏 |
| `?` | 快捷键说明 |
| `Esc` | 关闭面板 |

触屏左右滑动翻页，滚轮也可翻页。地址 `#24` 可直接跳到第 24 页。

### 修改幻灯片

开场和问答在 [interactive.ts](web/src/slides/interactive.ts)，五幕分别在 [application.ts](web/src/slides/application.ts)、[data.ts](web/src/slides/data.ts)、[network.ts](web/src/slides/network.ts)、[scale.ts](web/src/slides/scale.ts) 和 [media.ts](web/src/slides/media.ts)。全景、排查框架和参考资料随[页序入口](web/src/slides/index.ts)登记。

[母版](web/src/slides/_templates.ts)接收正文、讲稿和架构状态。`stepOnly(0, ...)` 是初始帧，`revealAt(n, ...)` 从第 `n` 步起保留。架构的 `stage`、`focus`、`status` 分别控制结构、焦点和故障；[架构配置](web/src/slides/architecture.ts)集中维护坐标和连接，请勿逐页改图。

### 现场彩排

投票应用、启动命令和停机演示见[现场投票](poll/README.md)。只预览幻灯片时，开场页可手动计票。
