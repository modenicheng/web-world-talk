# 现场投票

在仓库根目录安装并构建：

```sh
pnpm --dir web install --frozen-lockfile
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

用内网地址 `http://<主讲机内网 IP>:4173` 打开 `/slides/`。观众扫屏幕上的码进 `/vote/`，`/board/` 是备用大屏。若主讲机用 `localhost` 开 Slides，要在后端终端启动前把 `POLL_PUBLIC_ORIGIN` 设为上述内网地址，避免生成指向本机的二维码。

```sh
uv --directory poll run pollctl open
uv --directory poll run pollctl close
uv --directory poll run pollctl status
uv --directory poll run pollctl questions
```

初始未开票；`close` 不清票，也不关闭匿名提问。`questions` 只在讲者终端查看，挑选后口头回答。

## 讲到后端和数据库时

- **看请求**：在手机页或另一浏览器窗口的 Network 中看 `POST /api/poll/ballot` 和 `GET /api/poll/snapshot`，投屏只截业务字段。另开无痕窗口可投测试票。
- **停后端**：只停 Uvicorn，保留 Vite。让已投票的手机停留在结果页，另开一个窗口刷新投票页，对比旧统计与取数失败。用原命令重启 Uvicorn，票数恢复。
- **看记录**：在 SQLite 工具里对 `ballot` 表运行 `SELECT option_id FROM ballot WHERE option_id IS NOT NULL;`，只投屏选项列。

数据库默认写在 `poll/data/poll.sqlite3`。彩排可在运行服务和 `pollctl` 的终端都把 `POLL_DB` 设为同一个额外路径，例如 `data/rehearsal.sqlite3`；停启时保持路径不变。

测试：`uv --directory poll run --locked pytest`。
