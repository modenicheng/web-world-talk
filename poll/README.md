# 现场投票

在仓库根目录安装并构建：

```sh
pnpm --dir poll/frontend install --frozen-lockfile
pnpm --dir poll/frontend build
uv --directory poll sync --locked
```

## 开场

开两个终端，从仓库根目录执行：

```sh
uv --directory poll run --locked uvicorn lecture_poll.app:app --host 127.0.0.1 --port 8766 --timeout-graceful-shutdown 2
```

```sh
pnpm --dir poll/frontend preview --host 0.0.0.0 --port 4173 --strictPort
```

用内网地址 `http://<主讲机内网 IP>:4173/board/` 打开备用大屏。观众扫码进 `/vote/`。若从 `localhost` 打开大屏，把后端的 `POLL_PUBLIC_ORIGIN` 设为观众可访问的投票站源，避免二维码指向本机。

Slides 可独立构建和发布，见[其接入设置](../README.md#现场彩排)。

```sh
uv --directory poll run pollctl open
uv --directory poll run pollctl close
uv --directory poll run pollctl status
uv --directory poll run pollctl questions
```

初始未开票；先启动 FastAPI，再开票。FastAPI 用单进程，`open` / `close` 通过本机后端提交状态变更。`close` 不清票，也不关闭匿名提问。`questions` 只在讲者终端查看，挑选后口头回答。

## 讲到后端和数据库时

- **看请求**：在手机页的 Network 中看 `POST /api/poll/ballot` 和 `GET /api/poll/events`；需要单次 JSON 响应时单独打开 `/api/poll/snapshot`。投屏只截业务字段。
- **停后端**：只停 Uvicorn，保留 Vite。让已投票的手机停留在结果页，另开一个窗口刷新投票页，对比旧统计与取数失败。用原命令重启 Uvicorn，票数恢复。
- **看记录**：在 SQLite 工具里对 `ballot` 表运行 `SELECT option_id FROM ballot WHERE option_id IS NOT NULL;`，只投屏选项列。

数据库默认写在 `poll/data/poll.sqlite3`。彩排可在运行服务和 `pollctl` 的终端都把 `POLL_DB` 设为同一个额外路径，例如 `data/rehearsal.sqlite3`；停启时保持路径不变。

测试：`uv --directory poll run --locked pytest`。
