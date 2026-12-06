import '../../styles/scale.css';
import cdnAustraliaMeme from '../assets/memes/cdn-australia.webp';
import { teaching, stepOnly, revealAt, compare, flow, tile, note } from './_templates.js';
import { outlineIcon } from './_icons.js';

const qcon = 'https://qcon.infoq.cn/2024/shanghai/presentation/6138';
const bilibiliApi = 'https://cloud.tencent.com/developer/article/2022190';
const bilibiliIncident = 'https://cloud.tencent.cn/developer/article/2251012';
const msReport = 'https://www.365fanatic.com/wp-content/uploads/2026/11/postincidentreport-mo1550821.pdf';

const sourceLink = (url: string, text: string) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${text}</a>`;

interface DistributionFrame {
    title: string;
    explanation: string;
    online: number;
    pending?: boolean;
    stressed?: boolean;
}

function requestDots(path: string, requests: number[], failed: boolean): string {
    const dot = failed ? `<path class="request-packet" d="M0 -7 L7 0 L0 7 L-7 0 Z"/>
      <g class="request-drop"><path d="M-5 -5L5 5M5 -5L-5 5"/></g>` : '<circle r="6.5"/>';
    return `<g aria-hidden="true" style="--request-route: path('${path}')">
      ${requests.map((request) => `<g class="distribution-request${failed ? ' is-failed' : ''}" style="--request-delay: ${120 + request * 145}ms">${dot}</g>`).join('')}
    </g>`;
}

/** Same distributor and capacity scale for independent failure and shared-defect failure. */
function distribution(prefix: string, total: number, frame: DistributionFrame): string {
    const baseline = 40;
    const assignedCount = frame.pending ? total : frame.online;
    const demand = frame.online ? baseline * total / assignedCount : null;
    // Dispatch the same sample batch each time, round-robin among the assigned routes.
    const requests = Array.from({ length: total * 2 }, (_, i) => i);
    const colors = {
        ink: 'var(--ink)', muted: 'var(--muted)', rule: 'var(--line)',
        route: 'var(--access)', live: 'var(--access-bg)', fault: 'var(--fault)', faultSurface: 'var(--fault-bg)',
    };
    const peers = Array.from({ length: total }, (_, i) => {
        // Withdraw instances from right to left, so each surviving path keeps its position.
        const online = i < frame.online;
        const x = (1000 / total) * (i + 0.5);
        const width = Math.min(210, 1000 / total - 20);
        const left = x - width / 2;
        const assigned = i < assignedCount;
        const state = !online ? '失效' : frame.stressed ? '承压' : '正常';
        const text = online && !frame.stressed ? colors.ink : colors.fault;
        const track = width - 40;
        const pathWidth = assigned && demand !== null ? 2 + demand / 45 : 2;
        const path = `M500 69 C500 112 ${x} 110 ${x} 159`;
        const stateColor = !online || frame.stressed ? colors.fault : colors.route;
        return {
            route: `<path d="${path}" fill="none"
                stroke="${assigned ? (online ? colors.route : colors.fault) : colors.rule}"
                stroke-width="${pathWidth}"${!assigned || !online ? ' stroke-dasharray="6 6"' : ''}/>
              ${assigned ? `<path d="M${x - 5} 152 L${x} 159 L${x + 5} 152" fill="none" stroke="${online ? colors.route : colors.fault}" stroke-width="2.5"/>` : ''}`,
            dots: assigned ? requestDots(path, requests.filter((request) => request % assignedCount === i), !online) : '',
            card: `<g data-distribution-peer="${i}" data-online="${online}"><rect x="${left}" y="171" width="${width}" height="106" rx="8"
                fill="${!online || frame.stressed ? colors.faultSurface : colors.live}"
                stroke="${!online || frame.stressed ? colors.fault : colors.rule}"${!online ? ' stroke-dasharray="5 5"' : ''}/>
              <g color="${stateColor}">${outlineIcon(total === gatewayCount ? 'router' : 'server', x - (total === gatewayCount ? 51 : 72), 182, 24)}</g>
              <text x="${x + 12}" y="202" font-size="23" font-weight="650">${prefix} ${i + 1}</text>
              <text x="${x}" y="234" fill="${text}" font-size="22">${state}</text>
              ${online && demand !== null ? `<rect x="${left + 20}" y="248" width="${track}" height="8" rx="4" fill="#cdd6d8"/>
                <rect class="distribution-load" x="${left + 20}" y="248" width="${track * Math.min(demand, 200) / 200}" height="8" rx="4" fill="${stateColor}"/>
                <path d="M${x} 243 V261" stroke="${colors.ink}" stroke-width="2"/>` : `<path class="distribution-down" d="M${x - 8} 247l16 14m-16 0l16 -14" pathLength="1"/>`}</g>`,
        };
    });
    const demandLine = demand === null ? '无存活节点可接手' : `存活节点的单台理论负荷：${demand}%`;
    const routeLabel = assignedCount === 0
        ? `${total}台${prefix}均不可用，请求无法转发`
        : `请求经调度分给${assignedCount}台${prefix}，当前${frame.online}台可用${frame.pending ? '，仍尝试向失效节点发送请求' : ''}`;
    return `<div class="distribution">
      <div class="distribution-head">
        <div class="mini-heading">${frame.title}</div>
        <div class="distribution-availability${frame.online ? '' : ' fault-text'}"><strong>${frame.online}/${total}</strong> 台可用</div>
      </div>
      <p class="caption">${frame.explanation}</p>
      <svg viewBox="0 0 1000 288" width="100%" role="img" aria-label="${routeLabel}">
        <g text-anchor="middle" fill="${colors.ink}">
          ${peers.map((peer) => peer.route).join('')}
          ${peers.map((peer) => peer.dots).join('')}
          <rect x="380" y="8" width="240" height="62" rx="8" fill="${colors.live}" stroke="${colors.route}"/>
          <g color="${colors.route}">${outlineIcon('network', 432, 26, 26)}</g>
          <text x="516" y="48" font-size="25" font-weight="650">负载均衡</text>
          ${peers.map((peer) => peer.card).join('')}
        </g>
      </svg>
      <p class="distribution-demand${frame.stressed || !frame.online ? ' fault-text' : ''}">${demandLine}</p>
    </div>`;
}

const backendCount = 3;
const gatewayCount = 5;

const failover: DistributionFrame[] = [
    { online: 3, title: '多跑几份后端，由负载均衡分摊请求（横向扩展）', explanation: '请求从统一入口进入，均匀分给三个相同实例；计票结果仍写入同一份共享数据库。' },
    { online: 2, pending: true, title: '其中一台停止响应', explanation: '健康检查发现异常前，发往该实例的部分请求会失败或超时。' },
    { online: 2, title: '摘除故障实例，其余两台接手新请求', explanation: '新流量改走两条健康路径；前提是剩余实例仍有容量余量。' },
];

const cascadeFocus = ['ingress', 'load-balancer', 'ingress-load-balancer'];
const cascadeDegraded = {
    stage: 'S9', focus: cascadeFocus, status: { 'load-balancer': 'degraded' }, label: '故障在共享接入层扩散',
} as const;

const cascade: DistributionFrame[] = [
    { online: 5, title: '五台网关共同接单', explanation: '流量均分给五台网关，共同潜伏的缺陷尚未触发。' },
    { online: 4, title: '一台失效，流量转给其余四台', explanation: '请求改走四条可用路径，每台分到的负载随之升高。' },
    { online: 2, stressed: true, title: '相同缺陷在高负载下触发，只剩两台', explanation: '其余机器陆续触发同一缺陷，全部流量压向最后两台。' },
    { online: 1, stressed: true, title: '最后一台接到全部流量', explanation: '请求已远超单台额定容量，重启后接到积压流量也会再次失效。' },
    { online: 0, title: '五台全部失效，自动切流反而放大故障', explanation: '冗余能应对独立故障，但无法消除共同缺陷；已存客户数据未受影响。' },
];

function destinations(): string {
    return `<div class="service-destinations">
      ${tile('账号', '', 'app', 'device-desktop')}${tile('稿件', '', 'app', 'file-code')}${tile('评论', '', 'app', 'api')}
    </div>`;
}

function apiRoute(mediated: boolean): string {
    const connector = (paths: string) => `<svg aria-hidden="true" viewBox="0 0 440 42" width="100%" height="42" class="service-connector">
      <path d="${paths}" fill="none" stroke="var(--access)" stroke-width="2.5"/>
    </svg>`;
    const line = connector('M220 0 V36 m-6 -6 l6 6 l6 -6');
    const branch = connector('M220 0 V19 H74 V36 m-6 -6 l6 6 l6 -6 M220 19 V36 m-6 -6 l6 6 l6 -6 M220 19 H366 V36 m-6 -6 l6 6 l6 -6');
    return `${tile('视频页', '', 'client', 'video')}
      ${mediated ? `${line}${tile('API 网关', '统一接入、转发与鉴权限流，按页面聚合数据', 'access', 'router')}` : ''}
      ${branch}${destinations()}`;
}

function archCompareVisual(kind: 'monolith' | 'micro'): string {
    if (kind === 'monolith') {
        const entry = 'M 14 162 H 178';
        const routes = [
            { d: 'M 254 162 H 274 V 88 H 294', y: 88, label: '投票', sub: '校验、计票', cls: 'ac-mod--vote', badge: '× 跟着停机' },
            { d: 'M 254 162 H 294', y: 162, label: '统计', sub: '查询结果', cls: 'ac-mod--msg', badge: '× 跟着停机' },
            { d: 'M 254 162 H 274 V 236 H 294', y: 236, label: '发通知', sub: '发送消息', cls: 'ac-mod--notify', badge: '× 耗尽内存' },
        ];
        return `<svg class="arch-compare-svg arch-compare-svg--monolith" viewBox="0 0 540 310" role="img" aria-label="单体进程动画：一路流量进入同一个后端进程，由进程内路由分发到投票、统计、发通知模块。当发通知模块耗尽内存导致致命故障时，整个进程崩溃停机，入口拒绝后续请求。">
          <!-- 单一外部入口流量 -->
          <text class="ac-entry-label" x="14" y="142">用户请求</text>
          <path class="ac-track ac-entry-track" d="${entry}"/>
          <path class="ac-arrow ac-entry-track" d="M 170 156 L 178 162 L 170 168"/>
          <circle class="ac-dot ac-dot--mono-in" r="5.5" style="--ac-path: path('${entry}'); --ac-delay: 0ms"/>
          <circle class="ac-dot ac-dot--mono-in" r="5.5" style="--ac-path: path('${entry}'); --ac-delay: 900ms"/>
          <g transform="translate(116 162)"><g class="ac-block-x ac-block-x--mono"><path d="M -8 -8 L 8 8 M 8 -8 L -8 8"/></g></g>

          <!-- 同一个后端进程（整块随崩溃震动并变红） -->
          <g class="ac-monolith-shake">
            <g class="ac-frame ac-monolith-frame">
              <rect x="146" y="16" width="378" height="278" rx="8"/>
              <text class="ac-frame-title" x="164" y="44">同一个后端进程 · 共享内存与运行环境</text>
              <text class="ac-crash-badge" x="164" y="44">× 局部致命错误 → 整个进程停机</text>
            </g>

            <!-- 进程内路由分发节点 -->
            <g class="ac-router ac-router--mono" transform="translate(182 130)">
              <rect width="72" height="64" rx="5"/>
              <text x="36" y="28" text-anchor="middle">进程</text>
              <text x="36" y="50" text-anchor="middle">路由</text>
            </g>

            <!-- 内部路由连线与模块 -->
            ${routes.map(({ d, y, label, sub, cls, badge }, i) => `
              <path class="ac-track ac-inner-track" d="${d}"/>
              <path class="ac-arrow ac-inner-track" d="M 288 ${y - 5} L 294 ${y} L 288 ${y + 5}"/>
              <circle class="ac-dot ac-dot--mono-inner" r="4.5" style="--ac-path: path('${d}'); --ac-delay: ${300 + i * 600}ms"/>
              <g class="ac-unit ${cls}" transform="translate(298 ${y - 26})">
                <rect width="208" height="52" rx="5"/>
                <text class="ac-unit-name" x="14" y="24">${label}</text>
                <text class="ac-unit-sub" x="14" y="44">${sub}</text>
                <text class="ac-unit-state ac-state-ok" x="196" y="32" text-anchor="end">正常</text>
                <text class="ac-unit-state ac-state-down" x="196" y="32" text-anchor="end">${badge}</text>
              </g>
            `).join('')}
          </g>
        </svg>`;
    }
    const entry = 'M 14 162 H 124';
    const routes = [
        { d: 'M 200 162 H 224 V 74 H 254', y: 74, title: '投票进程', sub: '校验、计票', cls: 'ac-proc--vote', failed: false },
        { d: 'M 200 162 H 254', y: 162, title: '统计进程', sub: '查询结果', cls: 'ac-proc--msg', failed: false },
        { d: 'M 200 162 H 224 V 250 H 254', y: 250, title: '通知进程', sub: '发送消息', cls: 'ac-proc--notify', failed: true },
    ];
    return `<svg class="arch-compare-svg arch-compare-svg--micro" viewBox="0 0 540 310" role="img" aria-label="微服务进程动画：一路流量经入口路由分发到三个独立进程。通知进程发生致命故障时仅该分支受阻，投票进程与统计进程照常接单。">
      <!-- 单一外部入口流量 -->
      <text class="ac-entry-label" x="14" y="142">用户请求</text>
      <path class="ac-track ac-micro-entry" d="${entry}"/>
      <path class="ac-arrow ac-micro-entry" d="M 116 156 L 124 162 L 116 168"/>
      <circle class="ac-dot ac-dot--micro-in" r="5.5" style="--ac-path: path('${entry}'); --ac-delay: 0ms"/>
      <circle class="ac-dot ac-dot--micro-in" r="5.5" style="--ac-path: path('${entry}'); --ac-delay: 900ms"/>

      <!-- 统一入口路由 -->
      <g class="ac-router ac-router--micro" transform="translate(128 128)">
        <rect width="72" height="68" rx="6"/>
        <text x="36" y="30" text-anchor="middle">入口</text>
        <text x="36" y="52" text-anchor="middle">路由</text>
      </g>

      <!-- 路由到三个独立进程 -->
      ${routes.map(({ d, y, title, sub, cls, failed }, i) => `
        <path class="ac-track ac-track--micro-${i}" d="${d}"/>
        <path class="ac-arrow ac-track--micro-${i}" d="M 248 ${y - 5} L 254 ${y} L 248 ${y + 5}"/>
        <circle class="ac-dot ac-dot--micro-${i}" r="4.5" style="--ac-path: path('${d}'); --ac-delay: ${300 + i * 600}ms"/>
        ${failed ? `<g transform="translate(236 ${y})"><g class="ac-block-x ac-block-x--micro-notify"><path d="M -6 -6 L 6 6 M 6 -6 L -6 6"/></g></g>` : ''}
        <g class="ac-proc ${cls}${failed ? ' ac-micro-shake' : ''}" transform="translate(258 ${y - 34})">
          <rect width="266" height="68" rx="7"/>
          <text class="ac-unit-name" x="16" y="28">${title}</text>
          <text class="ac-unit-sub" x="16" y="52">${sub}</text>
          <text class="ac-unit-state ac-state-ok" x="252" y="39" text-anchor="end">正常</text>
          <text class="ac-unit-state ac-state-down" x="252" y="39" text-anchor="end">${failed ? '× 单独故障' : '✓ 照常接单'}</text>
        </g>
      `).join('')}
    </svg>`;
}

function cdnVisual(): string {
    const cities = ['北京', '上海', '广州'];
    return `<svg class="cdn-diagram" viewBox="0 0 1000 353" role="img" aria-label="三地用户向远端源站请求同一份内容，加入 CDN 边缘缓存后改为就近请求，未命中才回源。">
      <defs><clipPath id="cdn-cache-route"><rect class="cdn-sweep-local" x="187" width="261" height="353"/></clipPath>
      <clipPath id="cdn-origin-route"><rect class="cdn-sweep-origin" x="656" width="156" height="353"/></clipPath></defs>
      <g class="cdn-direct">
        <path d="M189 47H640V162 M189 277H576V162 M189 162H810m-8-6 8 6-8 6" class="svg-main"/>
        <text class="svg-small" x="290" y="144">每次都远程取同一份内容</text>
      </g>
      <g class="cdn-cached">
        <g clip-path="url(#cdn-cache-route)">
          <path d="M189 47H446m-8-6 8 6-8 6 M189 162H446m-8-6 8 6-8 6 M189 277H446m-8-6 8 6-8 6" class="svg-main"/>
        </g>
        <g clip-path="url(#cdn-origin-route)">
          <path d="M658 162H810" class="svg-dash"/>
          <path d="M802 156l8 6-8 6" class="cdn-miss-arrow"/>
        </g>
        <text class="svg-small cdn-origin-label" x="734" y="145" text-anchor="middle">未命中才回源</text>
        <g aria-hidden="true" class="cdn-packets">${cities.map((_, i) => `<circle class="cdn-packet" cx="191" cy="${47 + i * 115}" r="6" style="--packet-delay:${i * 260}ms"/>`).join('')}<circle class="cdn-packet cdn-packet--origin" cx="660" cy="162" r="5"/></g>
        ${cities.map((_, i) => `<g class="cdn-cache${i === 1 ? ' cdn-cache--miss' : ''}" transform="translate(0 ${i * 115})"><rect x="446" y="20" width="212" height="54" rx="3"/>${outlineIcon(i === 1 ? 'cloud-off' : 'cloud', i === 1 ? 474 : 462, 35, 24)}<text x="568" y="47" dominant-baseline="central" text-anchor="middle">${i === 1 ? '缓存未命中' : '附近边缘缓存'}</text></g>`).join('')}
      </g>
      ${cities.map((city, i) => `<g transform="translate(0 ${i * 115})"><rect x="35" y="20" width="154" height="54" rx="3" fill="var(--client-bg)" stroke="var(--client)"/><text x="112" y="55" text-anchor="middle">${city}用户</text></g>`).join('')}
      <rect x="810" y="135" width="151" height="54" rx="3" fill="var(--data-bg)" stroke="var(--data)"/><text x="885" y="170" text-anchor="middle">源站</text>
    </svg>`;
}

export const scale = [
    // P21
    teaching({
        title: '同样一份静态文件，每次都要回源站拿吗？', chapter: 4,
        arch: [
            { stage: 'S5', focus: ['frontend', 'network', 'ingress', 'static-origin'], label: '各地访问同一台源站，路远且带宽吃紧' },
            { stage: 'S5', focus: ['frontend', 'network', 'ingress', 'static-origin'], label: '三地直连远端源站，重复传输同一份内容' },
            { stage: 'S6', focus: ['frontend', 'cdn', 'media-origin', 'frontend-cdn', 'cdn-media-origin'], label: '把可复用内容放到离用户更近的边缘节点' },
        ],
        body: `<div class="stack cdn-intro-stage" data-step-still>
          <div class="cdn-intro-top">
            <figure class="cdn-meme"><img src="${cdnAustraliaMeme}" width="515" height="640" alt="面试梗图：网页在澳大利亚加载 80 毫秒，在印度加载 600 毫秒，回答说把用户送到澳大利亚。" /></figure>
            <div class="cdn-diagram-wrap">
              ${stepOnly(0, '<p class="visual-label">同一套页面在不同地区打开速度差很多，常见做法是什么？</p>', { reserve: true })}
              ${stepOnly(1, '<p class="visual-label">各地直连远端源站：网络往返长、源站带宽先吃紧</p>')}
              ${stepOnly(2, '<p class="visual-label">加入 CDN（内容分发网络）：先问附近边缘节点</p>')}
              ${cdnVisual()}
            </div>
          </div>
          <div class="cdn-usecases">
            ${tile('前端页面资源', 'HTML / CSS / JS 发布后很少变', 'client', 'file-code')}
            ${tile('大包体与图片视频', '游戏安装包、图片、视频文件', 'data', 'video')}
            ${tile('低时效公共数据', '榜单、公告等短时可缓存结果', 'access', 'api')}
          </div>
          <div class="cdn-takeaway">${note('CDN 负责把不变内容挡在边缘，也能分担一部分突发或异常流量；但提交投票、登录、扣款这类实时业务仍必须回源站由后端处理。')}</div>
        </div>`,
        notes: `<p><strong>36:30–39:00｜</strong>分三步展开：① 先全区展示澳洲延迟梗图（80ms vs 600ms，回答“把用户送到澳大利亚”），停几秒让现场笑完。② 点下一步，梗图归位到左侧，亮出三地直连源站的问题与三类可复用场景（前后端分离后的静态前端、《原神》几十 GB 包体或视频、低时效榜单/公告）。③ 再点下一步，加入 CDN 边缘缓存：命中就近返回，未命中才回源。</p><p>收束边界：CDN 不仅缩短网络 I/O 往返、节省源站带宽，遇到突发流量或部分异常攻击流量时也能在边缘先挡掉一部分；但像提交投票、登录鉴权、下单扣款这类实时裁决绝不能交给缓存。引出下一页：把能缓存的流量挡在外面后，剩下的动态投票请求一台后端还是忙不过来，怎么办？</p>`,
    }),
    // P22
    teaching({
        title: '一台后端忙不过来，或者坏了一台怎么办？', chapter: 4, layout: 'demo',
        arch: { stage: 'S7', focus: ['load-balancer', 'backend-replicas', 'load-balancer-backend-replicas', 'database'], label: '负载均衡把动态请求分给多台后端，共用数据库' },
        body: `<div class="stack" data-step-still>
          <p class="visual-label">案例：三台投票后端分担请求与故障转移</p>
          ${failover.map((frame, i) => stepOnly(i, distribution('投票实例', backendCount, frame))).join('')}
          <p class="caption">圆点是下发的请求，红色菱形是未获响应的请求。负荷条中线表示单台额定容量；后端加机器不等于数据库自动扩容。</p>
        </div>`,
        notes: `<p><strong>39:00–41:30｜</strong>先停在 Step 0 讲清横向扩展与负载均衡：把同一套投票后端多跑几份，前面放负载均衡按规则派发请求；票数依然写入同一份共享数据库，不能各记各的，后端多跑几台也不等于数据库自动扩容。</p><p>再推进到 Step 1 和 Step 2：一台停止响应 → 尚未摘除时发往该节点的请求会失败 → 健康检查将其摘除后，新请求转由剩余健康实例接手。强调两个前提：已经发到故障节点的请求仍可能失败；其余实例必须还有容量余量。</p>`,
    }),
    // P23
    teaching({
        title: '功能越来越多，全写在一个程序里行不行？', chapter: 4,
        arch: { stage: 'S8', focus: ['business-services', 'load-balancer-business-services'], label: '把不同职责拆成独立运行的服务' },
        body: `<div class="stack" data-step-still>
          <div class="arch-compare-head">
            ${stepOnly(0, '<p class="visual-label">① 正常运行时：请求经入口分发到投票、统计、发通知</p>')}
            ${stepOnly(1, '<p class="visual-label fault-text">② 发通知耗尽内存导致致命崩溃：单体整进程停机，微服务只停通知进程</p>')}
          </div>
          ${compare(
              `<div class="mini-heading">单体应用</div>
              ${archCompareVisual('monolith')}
              <p class="caption">所有功能跑在同一进程里，结构简单；但局部致命错误可能拖垮整个服务。</p>`,
              `<div class="mini-heading">微服务</div>
              ${archCompareVisual('micro')}
              <p class="caption">各功能独立运行、各自扩容与隔离；同时增加了网络通信、联调与运维成本。</p>`,
          )}
          <p class="caption">B 站稿件生产演进案例：大单体 → 分层架构 → 微服务。</p>
        </div>`,
        source: sourceLink(qcon, 'QCon 上海 2024 · B 站稿件生产架构演进'),
        notes: `<p><strong>41:30–44:00｜</strong>先停在 Step 0：小项目把所有功能写在一个单体程序里通常最省事。但像 B 站视频页背后有账号、稿件、评论、弹幕、推荐等不同业务，团队规模和迭代节奏差异变大后，拆成独立运行的微服务有助于分工和按需扩容。</p><p>推进到 Step 1 看故障对照：假设“发通知”模块出现内存泄漏把进程打崩，单体里投票和统计会跟着一起停机；微服务里只有通知进程停摆，投票和统计照常接单。</p><p>留约 10 秒提问：发通知变慢或失败时，系统必须等通知发完才告诉用户投票成功吗？如果投票同步等待通知，故障依然会沿着调用链传回去。同时点明代价：拆分不是免费的，会带来跨进程通信、联调和运维复杂度。</p>`,
    }),
    // P24
    teaching({
        title: '服务拆开以后，页面怎么拿齐数据？', chapter: 4, layout: 'interactive',
        arch: [
            { stage: 'S8', focus: ['browser', 'business-services'], label: '业务已拆分，客户端直接找各服务' },
            { stage: 'S9', focus: ['ingress', 'load-balancer', 'api-adapter', 'business-services'], label: '共享接入层：入口、负载均衡与 API 网关' },
        ],
        body: `<div class="stack api-gateway-slide">
          <p class="visual-label">同一个视频页需要账号、稿件、评论等多个服务的数据</p>
          ${compare(
              `<div class="mini-heading">客户端直接逐个请求</div>${apiRoute(false)}
                <p class="caption">终端分别调用多个服务，再自行拼装结果。</p>`,
              `<div class="mini-heading">引入 API 网关</div>
                <div class="api-reveal">
                  ${stepOnly(0, `<p class="caption">服务拆细后，能否由统一入口代为转发并拼好数据？</p>`)}
                  ${revealAt(1, `${apiRoute(true)}<p class="caption">客户端只对接统一入口，由网关负责转发、鉴权限流与数据聚合。</p>`, { reserve: true })}
                </div>`,
          )}
          ${revealAt(1, note('公网入口（反代）、负载均衡与 API 网关同属<strong>共享接入层</strong>：随规模依次承担接流量、分流量、拼数据的职责。'), { reserve: true })}
        </div>`,
        source: sourceLink(bilibiliApi, 'B 站工程分享 · API 网关从 0 到 1 的演进'),
        notes: `<p><strong>44:00–45:30｜</strong>先停在 Step 0：业务拆开后，一个视频页要找账号、稿件、评论三个服务。如果让手机客户端分别去调、自己拼结果，不仅繁琐，后端一改动前端就得跟着改。</p><p>推进到 Step 1 引入 API 网关，并顺势把右侧地图里的三个紫色节点归拢成一个直观概念：前面的公网 HTTPS 入口（反向代理）、负载均衡和这里的 API 网关，本质上都在<strong>共享接入层</strong>工作——先管接进流量，机器多了管分摊流量，服务拆细了管鉴权限流和拼数据。顺着这句收束自然引出下一页：这么多业务都共用这层接入入口，万一入口自己出问题会怎样？</p>`,
    }),
    // P25
    teaching({
        title: 'B 站 2021：业务拆开了，共享入口还是会出故障', chapter: 4, layout: 'case',
        arch: { stage: 'S9', focus: ['ingress', 'load-balancer', 'ingress-load-balancer', 'business-services'], status: { 'load-balancer': 'offline' }, label: '故障发生在共享接入层，而非各业务同时出错' },
        body: `<div class="stack">
          <p class="visual-label">2021 年 7 月 13 日 · 共享接入层故障</p>
          ${flow(
              tile('一次特殊发布', '产生了一条未按预期处理的异常权重配置', 'app', 'server'),
              tile('调度陷入死循环', '入口负载均衡代码没有正确退出循环', 'fault', 'code'),
              tile('共享入口打满', '接入层 CPU 飙升至 100%，无法继续转发', 'fault', 'network'),
          )}
          ${note('业务已经拆成多个独立服务，但所有流量都经过同一层共享入口；入口卡死时，下游业务即使没坏也无法访问。')}
        </div>`,
        source: sourceLink(bilibiliIncident, '哔哩哔哩技术《2021.07.13 我们是这样崩的》（授权转载）'),
        notes: `<p><strong>45:30–47:00｜</strong>直接对照右侧地图高亮的负载均衡：2021 年 7 月 13 日 B 站事故并不是视频、评论、账号同时写出了 bug，而是一次特殊发布把异常权重配置（字符串形式的零权重）传进了共享接入层的负载均衡算法，算法没有按数值 0 退出而陷入死循环，把接入层 CPU 打到 100%。</p><p>主线聚焦因果，不展开 Lua 代码细节（留给问答补充）。结论很直接：微服务能隔离部分业务故障，但只要多个业务共用同一个接入层，共用入口本身就是关键依赖。过渡：下面看一个更反直觉的案例——原本用来救场的“自动切流”，怎么反而把故障放大了？</p>`,
    }),
    // P26
    teaching({
        title: 'Microsoft 365：三个条件撞上一个潜伏缺陷', chapter: 4, layout: 'case',
        arch: { stage: 'S9', focus: ['ingress', 'load-balancer', 'business-services'], status: { ingress: 'degraded' }, label: '异常压力集中到共享网关层' },
        body: `<div class="stack">
          <p class="visual-label">2026 年 11 月 12–13 日 · 主要影响 Exchange Online 等服务（持续近 24 小时）</p>
          ${tile('潜伏缺陷（2026 年 7 月起）', '一次系统更新在特定网关配置下引入了并发锁竞争——像多个操作反复争抢同一把钥匙，平时流量低时并未暴露', 'fault')}
          <div class="mini-heading">11 月 12 日，三个条件同时叠加</div>
          <div class="incident-factors">
            ${tile('额外流量转入', '美东 Teams 网络路由异常触发流量切换', 'net')}
            ${tile('可用余量减少', '例行维护期间约 14% 网关容量离线', 'net')}
            ${tile('访问高峰到来', '北美工作日业务请求持续攀升', 'net')}
          </div>
          ${note('三个条件叠加把负载推过临界点，网关在激烈争抢中耗尽算力并失去响应。')}
        </div>`,
        source: sourceLink(`${msReport}#page=6`, '微软最终事故报告 · EX1550543 / MO1550821，第 6–8 页（公开镜像）'),
        notes: `<p><strong>47:00–49:00｜</strong>区分诱因与根因：根因是 7 月起逐步部署的系统更新在特定网关配置下留下了潜伏缺陷——并发锁竞争，通俗说就是“多个操作反复抢同一把钥匙”，平时余量充足时潜伏了几个月都没事。</p><p>到了 11 月 12 日，三件事撞到了一起：美东 Teams 路由问题把流量切了过来、例行维护正好下线了约 14% 的容量、北美工作日高峰到来。压力把潜伏缺陷激发出来，网关开始失去响应。主线不纠缠 UTC 时刻表和多核硬件细节，下一页直接看触发之后为什么越扩越大。</p>`,
    }),
    // P27
    teaching({
        title: '自动切流，为什么把故障越推越远？', chapter: 4, layout: 'demo',
        arch: [
            { stage: 'S9', focus: cascadeFocus, label: '五台网关正常分担' },
            cascadeDegraded, cascadeDegraded, cascadeDegraded,
            { stage: 'S9', focus: cascadeFocus, status: { 'load-balancer': 'offline' }, label: '接入层无节点可接手' },
        ],
        body: `<div class="stack" data-step-still>
          <p class="visual-label">案例：五台带有相同潜伏缺陷的网关（对照 P22 健康故障转移）</p>
          ${cascade.map((frame, i) => stepOnly(i, distribution('网关', gatewayCount, frame))).join('')}
          <p class="caption">假设总流量不变、均分给存活节点；负荷条中线为单台额定容量。微软事故中北美受影响网关最严重时超 80% 无响应，随后切流扩散至其他区域。</p>
        </div>`,
        source: sourceLink(`${msReport}#page=6`, '微软最终事故报告 · 扩散机制第 6–8 页，Figure 1 见第 7 页（公开镜像）'),
        notes: `<p><strong>49:00–52:00｜</strong>五帧逐步演示雪崩效应：5 台正常 → 1 台失效 → 流量转给剩下 4 台，负载升高触发同一缺陷 → 只剩 2 台、1 台 → 全部失效。这里的 40%–200% 是教学模型里的理论负荷，用来呈现因果，不是实测 CPU。</p><p>直接对照前面 P22 的投票故障转移：P22 能接住，是因为其余实例健康且有余量；而这里所有网关都带着同一个潜伏缺陷，本意用来救场的自动切流把更高压力压向同区、再压向其他区域，甚至部分节点重启后刚接到积压流量就再次失效。</p><p>两起事故合在一起收束第四幕：增加机器、拆分服务、自动切流都在解决真实问题，但也会引入新的共享依赖与失效模式；冗余能应对独立故障，不能消除共同缺陷。同时顺口区分可用性与数据安全：微软该次事故中客户已存数据未受损，排队的企业邮件最终全部送达。</p>`,
    }),
];
