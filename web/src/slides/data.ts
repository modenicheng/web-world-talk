import { teaching, stepOnly, revealAt, flow, tile, note, stepButtons } from './_templates.js';
import bilibiliVideo from '../assets/evidence/bilibili-video.webp';
import bilibiliAuthor from '../assets/evidence/bilibili-author.webp';
import '../../styles/data.css';

const raceFrames = [
    { title: '初始：Chrome 有 10 票', stored: '10', summary: '接下来，两位同学各投一票。' },
    { title: 'A 读到 10', stored: '10', summary: 'A 算出 11，但还没写回。' },
    { title: 'B 也读到 10', stored: '10', summary: '两边各自加一，却都从同一个旧值起算。' },
    { title: 'A 写回 11', stored: '11', summary: 'B 准备写回的数没有随存储变化。' },
    { title: 'B 也写回 11：丢了一次更新', stored: '11', summary: '两个人都投了，为什么只多一票？' },
    { title: '正确做法：每票做一次不可分割的加一', stored: '12', summary: '让数据库执行原子加一，或用能防止覆盖的事务。' },
];

function raceTimeline(step: number): string {
    const fixed = step === 5;
    const cells = (events: (string | null)[]) => events.map((event, index) =>
        `<td>${event && (fixed || index < step) ? `<strong>${event}</strong>` : '—'}</td>`).join('');
    const a = fixed ? ['加一：10 → 11', null] : ['读 10<br>算出 11', null, '写入 11', null];
    const b = fixed ? [null, '加一：11 → 12'] : [null, '也读 10<br>算出 11', null, '覆盖为 11'];
    return `<table class="proof-table" aria-label="A 和 B 的对齐时间线，从左向右">
      <thead><tr><th scope="col">时间 →</th><th scope="col">①</th><th scope="col">②</th>${fixed ? '' : '<th scope="col">③</th><th scope="col">④</th>'}</tr></thead>
      <tbody><tr><th scope="row">投票 A</th>${cells(a)}</tr><tr><th scope="row">投票 B</th>${cells(b)}</tr></tbody></table>`;
}

export const dataSlides = [
    // P11
    teaching({
        chapter: 2,
        title: '停机前确认过的票，重启后还能读到吗？',
        layout: 'demo',
        arch: [
            { stage: 'S2', focus: ['backend'], label: '先记下已确认的统计' },
            { stage: 'S3', focus: ['backend', 'database'], status: { backend: 'offline' }, label: '停后端，保留原存储' },
            { stage: 'S3', focus: ['backend', 'database', 'backend-database'], label: '新进程从原存储恢复读取' },
        ],
        body: `<div class="stack">
          <p class="visual-label">重启对账 · 教学示意，数字不代表现场实测</p>
          ${stepOnly(0, flow(tile('停机前', 'Chrome：10 票，已确认', 'app'), tile('原持久存储', '记录已保存', 'data')))}
          ${stepOnly(1, flow(tile('后端进程退出', '只在进程内存中的状态会消失', 'fault'), tile('原持久存储', '不删、不换', 'data')))}
          ${stepOnly(2, flow(tile('后端重新运行', '读取原存储', 'app'), tile('重启后对账', 'Chrome：仍是 10 票', 'data')))}
          ${stepButtons('重启演示下一步')}
          ${revealAt(2, note('持久数据留在进程之外；停机期间未确认的尝试不算进对账。'))}
        </div>`,
        notes: `<p>隔离环境先记下停机前已确认的数字，保留原存储，再重启并刷新大屏对账。只存在进程内存里的值不会随新进程回来；写入持久存储的记录才可能被新进程重新读到。</p><p>恢复超过 45 秒用脱敏录屏或本页替代。若真实结果不符，如实报告未恢复，不能拿这里的例数当证据。持久化也不能代替备份。</p>`,
    }),
    // P12
    teaching({
        chapter: 2,
        title: '一次确认投票，可以留下一行记录',
        arch: { stage: 'S3', focus: ['frontend', 'frontend-backend', 'backend', 'backend-database', 'database'], label: '从点击到持久记录' },
        body: `<div class="stack">
          ${flow(tile('前端', '选 Chrome', 'client'), tile('后端', '核对规则', 'app'), tile('数据库', '保存记录', 'data'))}
          <div><p class="visual-label">隔离彩排的 SQLite 记录 · 只投影选项字段</p>
          <table class="proof-table" aria-label="SQLite 实测记录的脱敏字段"><thead><tr><th scope="col"><code>ballot.option_id</code></th><th scope="col">选项含义</th></tr></thead>
          <tbody><tr><td><code>chrome</code></td><td>Chrome</td></tr></tbody></table></div>
          ${note('数据库管理可查询的记录；它不只是一个放文件的地方。')}
        </div>`,
        notes: `<p>若彩排确认可出示匿名数据库视图：先显示测试场次，再投一次测试票并刷新，找新增的一行。只显示已脱敏且讲述必要的字段；不展示真实身份或数据库连接信息。</p><p>本页只呈现隔离场次实际查询得出的选项，不展示会话标识。此应用创建会话时已有记录，首次有效提交填入选项；不承诺插入一条全新数据库记录，也不意味着所有投票系统都按这种结构存。</p>`,
    }),
    // P13
    teaching({
        chapter: 2,
        title: '两个人各加一，为什么只多了一票？',
        layout: 'interactive',
        arch: { stage: 'S3', focus: ['backend', 'backend-database', 'database'], label: '同时处理两次更新' },
        body: `<div class="stack">
          <p class="visual-label">并发教学示意 · 同一个 Chrome 计数器</p>
          ${raceFrames.map(({ title, stored, summary }, step) => stepOnly(step, `<div class="stack">
            <div class="mini-heading">${title}</div>
            ${raceTimeline(step)}
            <div>存储中的票数：<strong${step === 4 ? ' class="fault-text"' : ''}>${stored}</strong></div>
            ${note(summary)}</div>`)).join('')}
          ${stepButtons('看下一步')}
        </div>`,
        notes: `<p>按 6 步走：初值 10 → A 读 10 → B 也读 10 → A 写 11 → B 覆盖为 11 → 正确一次加一得到 12。讲到 11 停一下，请观众先说应该是多少，再翻最后一步。</p><p>这是“读、算、覆盖”的教学模型，不是已核验投票程序的算法。普通文件不是必然会坏，也能用锁等机制正确使用；数据库提供事务、并发控制和索引，应用仍要选对原子操作或事务。此处不展开 SQL。</p>`,
    }),
    // P14
    teaching({
        chapter: 2,
        title: '视频的资料，和视频文件不是一回事',
        arch: { stage: 'S3', focus: ['backend', 'backend-database', 'database'], label: '按数据的用途选择存储' },
        body: `<div class="stack">
          <figure class="video-evidence"><img src="${bilibiliVideo}" alt="B 站公开视频页，标题和播放量在播放器上方，播放器内为音乐视频画面。"><figcaption>
            <div><p class="visual-label">① 标题、作者、播放量</p><img class="video-author" src="${bilibiliAuthor}" alt="页面所示作者：索尼音乐中国"><p class="caption">结构化信息，便于查询统计。</p></div>
            <div><p class="visual-label">② 声音和画面</p><p class="caption">媒体文件，按需读取和传输。</p></div>
          </figcaption></figure>
          ${note('这是通用存储分工，不代表 B 站内部的表结构。')}
        </div>`,
        source: '<a href="https://www.bilibili.com/video/BV1GJ411x7h7/" target="_blank" rel="noopener noreferrer">B 站公开视频页截图 · 索尼音乐中国 ↗</a>',
        notes: `<p>先指标题、作者、播放量，再指画面。真实截图只证明用户看到哪些内容，不用于推断 B 站生产表结构。文件存储通常按目录路径取文件，对象存储通常按标识取内容。</p><p>持久化让数据重启后还能读；误删或设备损坏，需要独立且可恢复的备份。</p>`,
    }),
];
