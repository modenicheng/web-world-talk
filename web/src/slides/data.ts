import { teaching, stepOnly, flow, tile, note } from './_templates.js';
import { outlineIcon, type OutlineIcon } from './_icons.js';
import bilibiliVideo from '../assets/evidence/bilibili-video.webp';
import bilibiliAuthor from '../assets/evidence/bilibili-author.webp';
import '../../styles/data.css';

const raceFrames = [
    { title: '起点：Chrome 有 10 票', summary: 'A 还没写回，后端就开始处理 B。' },
    { title: 'A 读到 10', summary: 'A 算出 11，还没写回。' },
    { title: 'B 也读到 10', summary: 'B 也从旧值算出 11，存储中的票数仍是 10。' },
    { title: 'A 写回 11', summary: '存储中的票数变成 11，B 准备写回的值仍是 11。' },
    { title: 'B 覆盖为 11，少算一票', summary: 'B 用自己算出的 11 覆盖了 A 写入的 11。' },
    { title: '改用原子加一，两票都计入', summary: '从同样的 10 开始：A 把 10 加到 11，B 再把 11 加到 12。' },
];

const raceLanes = { a: 222, store: 548, b: 874 };
type RaceLane = keyof typeof raceLanes;
type RaceStep = 1 | 2 | 3 | 4 | 5;

function raceState(value: string, y: number, width: number, fault = false): string {
    const x = raceLanes.store;
    return `<g class="race-state tone-${fault ? 'fault' : 'data'}">
      <rect x="${x - width / 2}" y="${y - 19}" width="${width}" height="38" rx="3"/>
      <text x="${x}" y="${y + 8}" text-anchor="middle">${value}</text>
    </g>`;
}

function raceMessage(at: RaceStep, y: number, from: RaceLane, to: RaceLane, label: string,
    { state, fault = false, second = false }: { state?: string; fault?: boolean; second?: boolean } = {}): string {
    const start = raceLanes[from];
    const target = raceLanes[to];
    const direction = Math.sign(target - start);
    const badgeWidth = at === 5 ? 124 : 66;
    const end = target - direction * (state ? badgeWidth / 2 + 5 : 6);
    const tail = end - direction * 13;
    const reply = from === 'store';
    const ordinal = at === 5 ? (second ? 2 : 1) : at;
    const steps = at === 5 ? '5' : Array.from({ length: 5 - at }, (_, i) => at + i).join(' ');
    return `<g class="race-message tone-${fault ? 'fault' : 'app'}${direction < 0 ? ' race-message--reverse' : ''}${second ? ' race-message--second' : ''}"
          data-race-at="${at}" data-race-steps="${steps}" transform="translate(0 ${y})">
      <rect class="race-message__band" x="96" y="-44" width="922" height="67" rx="3"/>
      <circle class="race-message__tick" cx="56" r="15"/>
      <text class="race-message__ordinal" x="56" y="7" text-anchor="middle">${ordinal}</text>
      <g class="race-message__reveal">
        <circle class="race-message__source" cx="${start}" r="5"/>
        <path class="race-message__line${reply ? ' race-message__line--reply' : ''}" d="M ${start} 0 H ${reply ? end : tail}"/>
        <path class="race-message__tip${reply ? ' race-message__tip--open' : ''}" d="M ${tail} -7 L ${end} 0 L ${tail} 7${reply ? '' : ' Z'}"/>
        <text class="race-message__label" x="${(start + end) / 2}" y="-12" text-anchor="middle">${label}</text>
        ${state ? raceState(state, 0, badgeWidth, fault) : ''}
      </g>
    </g>`;
}

function raceSequence(): string {
    const participants: { x: number; label: string; tone: 'app' | 'data'; icon: OutlineIcon }[] = [
        { x: raceLanes.a, label: '请求 A', tone: 'app', icon: 'api' },
        { x: raceLanes.store, label: '数据库', tone: 'data', icon: 'database' },
        { x: raceLanes.b, label: '请求 B', tone: 'app', icon: 'api' },
    ];
    // Only the HTML captions register deck steps. The SVG stays mounted; CSS reveals its messages.
    return `<figure class="race-sequence">
      <figcaption>
        <span>Chrome 票数</span>
        <strong class="race-mode race-mode--split">读 → 算 → 写</strong>
        <strong class="race-mode race-mode--atomic">从初值重演：原子 +1</strong>
      </figcaption>
      <svg viewBox="0 0 1060 482" role="img" aria-labelledby="race-title" aria-describedby="race-description">
        <title id="race-title">两次投票的计数时序</title>
        <desc id="race-description">时间从上往下。请求 A 与请求 B 位于数据库两侧；每一步的变化见图下说明。</desc>
        <text class="race-time-label" x="56" y="54" text-anchor="middle">时间</text>
        <path class="race-time" d="M 56 80 V 457 M 49 449 L 56 457 L 63 449"/>
        ${participants.map(({ x, label, tone, icon }) => `<path class="race-lifeline" d="M ${x} 70 V 457"/>
          <g class="race-participant tone-${tone}">
            <rect x="${x - 96}" y="18" width="192" height="52" rx="3"/>
            ${outlineIcon(icon, x - 71, 30, 28)}
            <text x="${x + 15}" y="54" text-anchor="middle">${label}</text>
          </g>`).join('')}
        ${raceState('10', 113, 66)}
        <text class="race-time-label" x="597" y="121">初值</text>
        ${raceMessage(1, 184, 'store', 'a', '读到 10')}
        ${raceMessage(2, 265, 'store', 'b', '也读到 10')}
        ${raceMessage(3, 346, 'a', 'store', '写回 11', { state: '11' })}
        ${raceMessage(4, 427, 'b', 'store', '覆盖为 11', { state: '11', fault: true })}
        ${raceMessage(5, 218, 'a', 'store', '原子 +1', { state: '10 → 11' })}
        ${raceMessage(5, 350, 'b', 'store', '原子 +1', { state: '11 → 12', second: true })}
      </svg>
      <div class="race-summary" aria-live="polite" aria-atomic="true">
        ${raceFrames.map(({ title, summary }, step) => `<div class="step-range" data-when="${step}" data-until="${step}">
          <strong${step === 4 ? ' class="fault-text"' : ''}>${title}</strong><p>${summary}</p>
        </div>`).join('')}
      </div>
    </figure>`;
}

export const dataSlides = [
    // P11
    teaching({
        chapter: 2,
        title: '停机前确认过的票，重启后还能读到吗？',
        layout: 'demo',
        arch: [
            { stage: 'S3', focus: ['backend', 'database'], label: '先记下已确认的统计' },
            { stage: 'S3', focus: ['backend', 'database'], status: { backend: 'offline' }, label: '停后端，保留原存储' },
            { stage: 'S3', focus: ['backend', 'database', 'backend-database'], label: '新进程从原存储恢复读取' },
        ],
        body: `<div class="stack restart-demo" data-step-still>
          <p class="visual-label">同一个数字，存放在两个地方</p>
          <figure class="restart-visual">
            <svg viewBox="0 0 1000 300" role="img" aria-label="左侧是会随进程退出而清空的内存，右侧是重启后仍保留记录的数据库。">
              <g class="tone-app restart-memory">
                <rect class="restart-card" x="22" y="36" width="375" height="224" rx="6"/>
                <text class="restart-title" x="45" y="85">后端进程内存</text>
                <rect class="restart-slot" x="45" y="119" width="329" height="61" rx="4"/>
                <g class="restart-before"><text class="restart-count" x="210" y="159" text-anchor="middle">Chrome · 10 票</text></g>
                <g class="restart-lost"><text class="restart-empty" x="210" y="159" text-anchor="middle">— 空 —</text><text class="restart-count restart-ghost" x="210" y="159" text-anchor="middle">Chrome · 10 票</text></g>
                <g class="restart-loaded"><text class="restart-count" x="210" y="159" text-anchor="middle">Chrome · 10 票</text></g>
                <text class="restart-detail restart-before" x="45" y="225">进程正在运行</text>
                <text class="restart-detail restart-lost" x="45" y="225">× 进程退出，内存清空</text>
                <text class="restart-detail restart-loaded" x="45" y="225">新进程从数据库读回</text>
              </g>
              <g class="tone-data restart-database">
                <rect class="restart-card" x="603" y="36" width="375" height="224" rx="6"/>
                <text class="restart-title" x="626" y="85">数据库</text>
                <rect class="restart-slot" x="626" y="119" width="329" height="61" rx="4"/>
                <text class="restart-count" x="791" y="159" text-anchor="middle">Chrome · 10 票</text>
                <text class="restart-detail" x="626" y="225">✓ 记录已保存</text>
              </g>
              <g class="restart-loaded restart-read">
                <path d="M584 150H416m10-8-10 8 10 8"/>
                <text x="500" y="127" text-anchor="middle">读取记录</text>
                <circle cx="580" cy="150" r="6"/>
              </g>
            </svg>
          </figure>
          <div class="restart-conclusion" aria-live="polite">
            ${stepOnly(0, note('停机前：内存有票数，数据库也有已保存的记录。'))}
            ${stepOnly(1, note('停机后：内存清空，右边数据库的 10 票没动。'))}
            ${stepOnly(2, note('重启后：新进程读取数据库，票数恢复为 10。'))}
          </div>
        </div>`,
        notes: `<p>隔离环境先记下停机前已确认的数字，保留原存储，再重启并刷新大屏对账。只存在进程内存里的值不会随新进程回来；写入持久存储的记录才可能被新进程重新读到。</p><p>恢复超过 45 秒用脱敏录屏或本页替代。若真实结果不符，如实报告未恢复，不能拿这里的例数当证据。持久化也不能代替备份。</p>`,
    }),
    // P12
    teaching({
        chapter: 2,
        title: '一次确认投票，可以留下一行记录',
        arch: { stage: 'S3', focus: ['frontend', 'frontend-backend', 'backend', 'backend-database', 'database'], label: '从点击到持久记录' },
        body: `<div class="stack">
          ${flow(tile('前端', '选 Chrome', 'client', 'browser'), tile('后端', '核对规则', 'app', 'server'), tile('数据库', '保存记录', 'data', 'database'))}
          <div><p class="visual-label">案例：SQLite 投票记录</p>
          <table class="proof-table" aria-label="SQLite 投票记录示例"><thead><tr><th scope="col"><code>ballot.option_id</code></th><th scope="col">选项含义</th></tr></thead>
          <tbody><tr><td><code>chrome</code></td><td>Chrome</td></tr></tbody></table></div>
          ${note('数据库管理可查询的记录；它不只是一个放文件的地方。')}
        </div>`,
        notes: `<p>若彩排确认可出示匿名数据库视图：先显示测试场次，再投一次测试票并刷新，找新增的一行。只显示已脱敏且讲述必要的字段；不展示真实身份或数据库连接信息。</p><p>本页只呈现隔离场次实际查询得出的选项，不展示会话标识。此应用创建会话时已有记录，首次有效提交填入选项；不承诺插入一条全新数据库记录，也不意味着所有投票系统都按这种结构存。</p>`,
    }),
    // P13
    teaching({
        chapter: 2,
        title: 'A 在等数据库，B 为什么也要等？',
        arch: { stage: 'S3', focus: ['frontend', 'frontend-backend', 'backend', 'backend-database', 'database'], label: '一个后端可以同时处理多个请求' },
        body: `<div class="stack">
          <p>对投票这类 Web 请求，校验和加一很快，主要耗时往往是等数据库读写或网络返回。这类输入与输出叫 I/O。</p>
          <figure class="request-timing">
            <svg viewBox="0 0 1060 320" role="img" aria-label="A 的计算只占一小段，等待数据库写回占了大段。排队时 B 等 A 结束；并发时 B 在 A 等 I/O 时就能先读票数。">
              <text class="timing-label" x="24" y="88">排队处理</text>
              <text class="timing-label" x="24" y="190">并发处理</text>
              <path class="timing-rule" d="M232 117H1024 M232 264H1024"/>
              <path class="timing-axis" d="M232 296H1020m-9-7 9 7-9 7"/>
              <text class="timing-detail" x="150" y="304">时间</text>
              ${[49, 151].map(y => `<g class="timing-a"><rect x="232" y="${y}" width="128" height="46" rx="3"/><text x="247" y="${y + 32}">A · 计算</text></g>
                <g class="timing-wait"><rect x="360" y="${y}" width="328" height="46" rx="3"/><text x="386" y="${y + 32}">A · 等待数据库写回（I/O）</text></g>`).join('')}
              <g class="timing-b"><rect x="688" y="49" width="256" height="46" rx="3"/><text x="710" y="81">B · 这时才开始</text></g>
              <path class="timing-guide" d="M688 96V250"/>
              <g class="timing-b"><rect x="437" y="204" width="270" height="46" rx="3"/><text x="457" y="236">B · 先读当前票数</text></g>
            </svg>
          </figure>
          ${note('并发不是让数据库写得更快，而是让后端在等 I/O 时先处理 B。')}
        </div>`,
        notes: `<p>A 可能在等数据库读写，或等另一个服务返回。后端不必空等，可以先推进 B，让多个请求的处理时间重叠，这就是并发；不要求两件事在同一时刻执行。</p><p>指并发图中 B 的起点和 A 的终点：B 可以先读票数。如果 A 此时还没有写回，B 会读到什么？下一页沿这两个请求走一遍。</p>`,
    }),
    teaching({
        chapter: 2,
        title: '两个人各加一，为什么只多了一票？',
        layout: 'interactive',
        arch: { stage: 'S3', focus: ['backend', 'backend-database', 'database'], label: '同时处理两次更新' },
        body: raceSequence(),
        notes: `<p>时序图从上往下读。A、B 是后端对两次请求的处理，不代表两台机器。虚线箭头表示读取结果，实线箭头表示写入或加一请求，中间的方框标出存储中的票数。</p><p>从 10 开始：A 和 B 都读到 10，各自算出 11。A 先写回 11，B 再拿旧值算出的 11 覆盖它。翻最后一步前，请观众说出两次投票本应得到多少票。</p><p>最后一步从 10 重新演示，不是在 11 上继续。每次加一都由存储在一个不可分割的操作中完成：示例里 A 把 10 加到 11，随后 B 把 11 加到 12。A、B 的先后可以调换，结果不变。</p><p>这是“读、算、覆盖”的教学模型，不是已核验投票程序的算法。普通文件也能用锁等机制正确更新；数据库提供事务等并发控制机制，但应用仍须选对原子操作或事务。本页不展开 SQL。</p>`,
    }),
    // P15
    teaching({
        chapter: 2,
        title: '视频的资料，和视频文件不是一回事',
        arch: { stage: 'S3', focus: ['backend', 'backend-database', 'database'], label: '按数据的用途选择存储' },
        body: `<div class="stack">
          <figure class="video-evidence"><img src="${bilibiliVideo}" alt="B 站公开视频页，标题和播放量在播放器上方，播放器内为音乐视频画面。"><figcaption>
            <div><p class="visual-label">① 标题、作者、播放量</p><img class="video-author" src="${bilibiliAuthor}" alt="页面所示作者：索尼音乐中国"><p class="caption">结构化信息，便于查询统计。</p></div>
            <div><p class="visual-label">② 声音和画面</p><p class="caption">媒体文件，按需读取和传输。</p></div>
          </figcaption></figure>
          ${note('资料用于查询，媒体文件用于播放。')}
        </div>`,
        source: '<a href="https://www.bilibili.com/video/BV1GJ411x7h7/" target="_blank" rel="noopener noreferrer">B 站公开视频页截图 · 索尼音乐中国 ↗</a>',
        notes: `<p>先指标题、作者、播放量，再指画面。真实截图只证明用户看到哪些内容，不用于推断 B 站生产表结构。文件存储通常按目录路径取文件，对象存储通常按标识取内容。</p><p>持久化让数据重启后还能读；误删或设备损坏，需要独立且可恢复的备份。</p>`,
    }),
];
