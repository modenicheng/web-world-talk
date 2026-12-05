# 理解 Web 世界：从一次投票到网络与音视频

一场 60 分钟的社团分享：55 分钟主讲、5 分钟问答。网页幻灯片共 36 页：35 页主讲、1 页问答（含参考资料）。

## 根目录（讲稿 / 资料）

| 文件 | 内容 |
| --- | --- |
| `report-outline.md` | 讲座大纲（七幕结构、时间分配、案例边界） |
| `speaker-notes.md` | 旧 deck 导出的逐页讲稿本（重做时可参考） |
| `《理解 Web 世界：从一次投票到网络与音视频》完整逐字稿.md` | 完整逐字稿 |
| `meme-search-list.md` | 梗图检索清单与来源 |
| `assets/` | 第三方梗图素材（不纳入项目许可） |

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
| `S` | 投票设置 |
| `?` | 快捷键说明 |
| `Esc` | 关闭面板 |

触屏左右滑动翻页，滚轮也可翻页。地址 `#24` 可直接跳到第 24 页。

### 修改幻灯片

开场和问答在 [interactive.ts](web/src/slides/interactive.ts)，五幕分别在 [application.ts](web/src/slides/application.ts)、[data.ts](web/src/slides/data.ts)、[network.ts](web/src/slides/network.ts)、[scale.ts](web/src/slides/scale.ts) 和 [media.ts](web/src/slides/media.ts)。全景、排查框架和参考资料随[页序入口](web/src/slides/index.ts)登记。

[母版](web/src/slides/_templates.ts)接收正文、讲稿和架构状态。`stepOnly(0, ...)` 是初始帧，`revealAt(n, ...)` 从第 `n` 步起保留。架构的 `stage`、`focus`、`status` 分别控制结构、焦点和故障；[架构配置](web/src/slides/architecture.ts)集中维护坐标和连接，请勿逐页改图。

### 现场彩排

Slides 和[投票应用](poll/README.md)各自构建、各自部署。`pnpm --dir web build` 的产物可直接放到静态托管或 CDN。投票服务连不上时，可切换到手动计票。

在 Slides 按 `S` 设置投票站地址（只填协议、主机和端口）。默认沿用 Slides 的协议和主机，端口为 `4173`；清空再保存即可恢复默认。保存后立即切换，刷新后仍保留，无需重新构建。

启动 FastAPI 前，把 `POLL_SLIDES_ORIGIN` 设为 Slides 页面所在的源，例如本机预览用 `http://127.0.0.1:5173`。Slides 只读票数，提交投票和匿名提问仍在投票站完成。

公网 HTTPS 版 Slides 如需实时票数，应连接浏览器可达的 HTTPS 投票入口；内网 HTTP 投票用内网版 Slides 即可，不必为公开讲稿而开放投票服务。

## 许可

- **项目代码**（投票应用、幻灯片播放器和样式）采用 [MIT 许可证](LICENSE)。再分发时保留版权及许可声明。
- **原创讲座内容**（大纲、讲稿、幻灯片文字和自绘图示）采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。转载或改编时请署名 **modenicheng** 并附许可证链接；在合理可行时链接本项目，如有改动请注明。
- **第三方素材不在上述授权范围内。** 梗图、B 站截图、微软报告图等保留原权利人的权利；来源见[梗图检索清单](meme-search-list.md)与课件引用。Tabler 图标适用其[原 MIT 许可证](web/public/TABLER-LICENSE.txt)。
