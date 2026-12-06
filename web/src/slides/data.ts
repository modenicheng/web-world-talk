import { teaching, stepOnly, flow, tile, note } from './_templates.js';
import { outlineIcon, type OutlineIcon } from './_icons.js';
import bilibiliVideo from '../assets/evidence/bilibili-video.webp';
import bilibiliAuthor from '../assets/evidence/bilibili-author.webp';
import '../../styles/data.css';

const raceFrames = [
    { title: '起点：假设总票数存着 10', summary: '如果程序直接改同一个总票数，A 还没写回，后端就先受理了 B。' },
    { title: 'A 读到 10', summary: 'A 算出 11，正在准备写回。' },
    { title: 'B 也读到 10', summary: 'B 同样从旧值算出 11，此时存储里的票数仍是 10。' },
    { title: 'A 写回 11', summary: '存储中的票数变成 11，但 B 手里准备写回的值仍是 11。' },
    { title: 'B 覆盖为 11，少算了一票', summary: 'B 用旧值算出的 11 覆盖了 A 刚刚写入的 11。' },
    { title: '改用原子加一，两票都计入', summary: '原子指“不可拆开”：把读、加一、写回捆成一步，A 把 10 加到 11，B 再把 11 加到 12。' },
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
        title: '后端重启后，停机前确认过的票还能回来吗？',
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
            ${stepOnly(0, note('停机前：内存有当前票数，数据库也有已保存的记录。'))}
            ${stepOnly(1, note('停机后：进程退出、内存清空，右侧数据库的 10 票仍在硬盘上。'))}
            ${stepOnly(2, note('重启后：新进程从数据库读回记录，票数恢复为 10。'))}
          </div>
        </div>`,
        notes: `<p><strong>17:00–19:00｜</strong>隔离环境先记下停机前已确认的数字，保留原存储，再重启并刷新大屏对账。只存在进程内存里的值会随进程退出而消失；写入持久存储的记录才可能被新进程重新读到。</p><p>恢复超过 45 秒用脱敏录屏或本页替代。若真实结果不符，如实说明未恢复，不拿例数当证据。</p>`,
    }),
    // P12
    teaching({
        chapter: 2,
        title: '一次确认投票，在数据库里长什么样？',
        arch: { stage: 'S3', focus: ['frontend', 'frontend-backend', 'backend', 'backend-database', 'database'], label: '从点击到持久记录' },
        body: `<div class="stack">
          ${flow(tile('前端', '选 Chrome', 'client', 'browser'), tile('后端', '核对规则', 'app', 'server'), tile('数据库', '保存记录', 'data', 'database'))}
          <div><p class="visual-label">案例：SQLite 投票记录</p>
          <table class="proof-table" aria-label="SQLite 投票记录示例"><thead><tr><th scope="col"><code>ballot.option_id</code></th><th scope="col">选项含义</th></tr></thead>
          <tbody><tr><td><code>chrome</code></td><td>Chrome</td></tr></tbody></table></div>
          ${note('数据库用来管理可查询的结构化记录；它不只是把文件存到硬盘。')}
        </div>`,
        notes: `<p><strong>19:00–20:00｜</strong>若彩排确认可出示匿名数据库视图：先显示测试场次，再投一次测试票并刷新，找到新增或填入的记录。只显示脱敏且必要的字段，不展示真实身份或连接凭据。</p><p>承接下一页：既然硬盘能存数据，能不能直接建一个普通文本文件记总票数？在回答前，先看程序处理请求时时间主要花在哪里。</p>`,
    }),
    // P13
    teaching({
        chapter: 2,
        title: '一次只处理一个请求太慢，时间花在了哪？',
        arch: { stage: 'S3', focus: ['frontend', 'frontend-backend', 'backend', 'backend-database', 'database'], label: '计算极快，I/O 等待才是开销大头' },
        body: `<div class="stack" data-step-still>
          <p>给一次请求的各个环节计时可以发现：校验和加一这类计算极快，真正耗时的是数据进出——读写硬盘、等网络回信、等数据库返回，统称 <strong>I/O（Input / Output）</strong>。</p>
          <figure class="request-timing">
            <svg viewBox="0 0 1060 374" role="img" aria-label="对比排队处理与并发处理：一次投票请求的纯计算很窄，读库和写库两段 I/O 占了大头。排队时 B 只能等 A 彻底完成；并发时后端在 A 等 I/O 的空档先处理数据已准备好的 B，B 在 A 写回前就已经读完了当前票数。">
              <!-- 图例 -->
              <g class="timing-legend">
                <rect class="legend-io" x="232" y="10" width="22" height="16" rx="2"/><text x="262" y="24">等待 I/O（读写 / 网络 · 慢）</text>
                <rect class="legend-cpu" x="546" y="10" width="22" height="16" rx="2"/><text x="576" y="24">计算（极快）</text>
                <rect class="legend-b" x="736" y="10" width="22" height="16" rx="2"/><text x="766" y="24">请求 B</text>
              </g>

              <!-- 第一行：排队处理 -->
              <text class="timing-label" x="24" y="108">排队处理</text>
              <text class="timing-sub" x="24" y="134">依次干等</text>
              <g class="timing-wait"><rect x="232" y="72" width="180" height="48" rx="3"/><text x="322" y="103" text-anchor="middle">A · 读库 (I/O)</text></g>
              <g class="timing-a"><rect x="414" y="72" width="54" height="48" rx="3"/><text x="441" y="103" text-anchor="middle">算</text></g>
              <g class="timing-wait"><rect x="470" y="72" width="210" height="48" rx="3"/><text x="575" y="103" text-anchor="middle">A · 写回 (I/O)</text></g>
              <g class="timing-b"><rect x="688" y="72" width="290" height="48" rx="3"/><text x="833" y="103" text-anchor="middle">B · 等 A 全部结束才开始</text></g>

              <path class="timing-rule" d="M232 150H1024"/>

              <!-- 第二行：并发处理（Step 1 展开） -->
              <g class="timing-concurrent">
                <text class="timing-label" x="24" y="218">并发处理</text>
                <text class="timing-sub" x="24" y="244">等 I/O 时切换</text>
                <g class="timing-wait"><rect x="232" y="176" width="180" height="46" rx="3"/><text x="322" y="206" text-anchor="middle">A · 读库 (I/O)</text></g>
                <g class="timing-a"><rect x="414" y="176" width="54" height="46" rx="3"/><text x="441" y="206" text-anchor="middle">算</text></g>
                <g class="timing-wait"><rect x="470" y="176" width="210" height="46" rx="3"/><text x="575" y="206" text-anchor="middle">A · 写回 (I/O)</text></g>
                <g class="timing-b timing-b-overlap"><rect x="332" y="234" width="212" height="46" rx="3"/><text x="438" y="264" text-anchor="middle">B · 先读当前票数</text></g>
                <g class="timing-b timing-b-tail"><rect x="546" y="234" width="54" height="46" rx="3"/><text x="573" y="264" text-anchor="middle">算</text></g>
                <g class="timing-b timing-b-tail"><rect x="602" y="234" width="210" height="46" rx="3"/><text x="707" y="264" text-anchor="middle">B · 写回 (I/O)</text></g>
                <!-- 冲突提示线：A 写回结束的位置晚于 B 读完的位置 -->
                <path class="timing-guide timing-guide--warn" d="M680 176V312"/>
                <text class="timing-warn" x="692" y="310">A 这时才写完；B 早已读完旧值</text>
              </g>

              <path class="timing-rule" d="M232 328H1024"/>
              <path class="timing-axis" d="M232 354H1020m-9-7 9 7-9 7"/>
              <text class="timing-detail" x="150" y="362">时间</text>
            </svg>
          </figure>
          <div class="timing-takeaway" aria-live="polite">
            ${stepOnly(0, note('几乎在所有场景里，计算都不是系统瓶颈，网络、硬盘等 I/O 才是开销大头。'))}
            ${stepOnly(1, note('A 等 I/O 时先切去处理数据已准备好的 B，这种交错推进叫<strong>并发</strong>；把耗时 I/O 交出去、结果回来再继续的做法常叫<strong>异步</strong>。'))}
          </div>
        </div>`,
        notes: `<p><strong>20:00–21:30｜</strong>先停在 Step 0：如果程序一次只处理一个请求，效率会很低。给请求各阶段计时会发现，真正占大头的不是计算，而是网络和数据库的 <strong>I/O（Input/Output，输入输出与读写）</strong>；不止数据库，硬盘读写、网络收发、标准输入输出甚至内存搬运，普遍都比纯计算慢得多。</p><p>推进到 Step 1：既然 A 大部分时间在等 I/O，后端可以在这段空档先处理其他数据已经准备好的请求，大幅提升整体效率，这就是<strong>并发</strong>（注意与多核同时计算的“并行”略有区分）。开发里常见的一种写法叫<strong>异步</strong>：发起 I/O 后不原地死等，等数据准备好再回来继续，先留个印象即可。随后指着虚线过渡：效率提高了，但 A 还没写回、B 已经读了旧值，会怎样？</p>`,
    }),
    // P14
    teaching({
        chapter: 2,
        title: '两个人同时投票，为什么可能只多了一票？',
        layout: 'interactive',
        arch: { stage: 'S3', focus: ['backend', 'backend-database', 'database'], label: '同时更新同一个数字' },
        body: raceSequence(),
        notes: `<p><strong>21:30–23:30｜</strong>先补一句前提：前面演示的投票表是每人记一行，但如果程序像普通文件或库存余额那样直接维护一个“总票数”，读写交错就会出问题。</p><p>时序图从上往下看，A、B 是同一后端同时受理的两次请求。从 10 开始：A、B 都读到 10，各自算出 11；A 写回 11，B 再用自己算出的 11 覆盖。翻最后一步前，先问现场本应是多少票。</p><p>最后一步从 10 重演：用“原子加一”解决——“原子”就是不可拆开，把读、加一、写回捆成一步，中间不许插队。数据库提供了事务、并发控制、索引等机制，应用也需要正确使用它们。</p>`,
    }),
    // P15
    teaching({
        chapter: 2,
        title: '视频的资料，和视频文件不是一回事',
        arch: { stage: 'S3', focus: ['backend', 'backend-database', 'database'], label: '按数据用途选择存储' },
        body: `<div class="stack">
          <figure class="video-evidence"><img src="${bilibiliVideo}" alt="B 站公开视频页，标题和播放量在播放器上方，播放器内为音乐视频画面。"><figcaption>
            <div><p class="visual-label">① 标题、作者、播放量</p><img class="video-author" src="${bilibiliAuthor}" alt="页面所示作者：索尼音乐中国"><p class="caption">结构化资料，适合数据库查询与统计。</p></div>
            <div><p class="visual-label">② 声音和画面</p><p class="caption">体积大的媒体文件，通常交由专门的文件存储管理。</p></div>
          </figcaption></figure>
          ${note('结构化资料进数据库，大文件另行存放；持久化只保证重启可读，防误删和硬件损坏还需要备份。')}
        </div>`,
        source: '<a href="https://www.bilibili.com/video/BV1GJ411x7h7/" target="_blank" rel="noopener noreferrer">B 站公开视频页截图 · 索尼音乐中国 ↗</a>',
        notes: `<p><strong>23:30–25:00｜</strong>用大家熟悉的 B 站页面说明存储分工：标题、作者、播放量是结构化资料，放数据库方便检索和统计；几百 MB 到几 GB 的实际视频文件，一般放进专门的文件或对象存储系统。这只是通用思路，不代表 B 站内部表结构。</p><p>最后补一句边界：持久化只说明重启还能读，如果程序误删或硬盘损坏，依然需要独立、可恢复的备份。过渡到第三幕：现在前端、后端、数据库都齐了，如果把本机做好的网页发给别人，别人能打开吗？</p>`,
    }),
];
