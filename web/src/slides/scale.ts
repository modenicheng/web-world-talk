import '../../styles/scale.css';
import figureAsset from '../assets/evidence/microsoft-figure-1.png';
import cdnAustraliaMeme from '../assets/memes/cdn-australia.webp';
import { teaching, stepOnly, revealAt, compare, flow, tile, note } from './_templates.js';
import { outlineIcon } from './_icons.js';

const qcon = 'https://qcon.infoq.cn/2024/shanghai/presentation/6138';
const bilibiliApi = 'https://cloud.tencent.com/developer/article/2022190';
const bilibiliIncident = 'https://cloud.tencent.cn/developer/article/2251012';
const msReport = 'https://www.365fanatic.com/wp-content/uploads/2026/11/postincidentreport-mo1550821.pdf?utm_source=chatgpt.com';
const msFigure = `${msReport}#page=7`;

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
          <text x="516" y="48" font-size="25" font-weight="650">请求调度</text>
          ${peers.map((peer) => peer.card).join('')}
        </g>
      </svg>
      <p class="distribution-demand${frame.stressed || !frame.online ? ' fault-text' : ''}">${demandLine}</p>
    </div>`;
}

const backendCount = 3;
const gatewayCount = 5;

const failover: DistributionFrame[] = [
    { online: 3, title: '三个实例共同接单', explanation: '请求从同一入口进入，依次分给三个实例。' },
    { online: 2, pending: true, title: '一个实例停止响应', explanation: '调度仍把请求发给这台实例，但它已经无法响应。' },
    { online: 2, title: '摘除故障实例，另外两台接手', explanation: '新请求只走两条可用路径，第三条路径不再接单。' },
];

const cascadeFocus = ['ingress', 'load-balancer', 'ingress-load-balancer'];
const cascadeDegraded = {
    stage: 'S9', focus: cascadeFocus, status: { 'load-balancer': 'degraded' }, label: '故障在接入层扩散',
} as const;

const cascade: DistributionFrame[] = [
    { online: 5, title: '五台网关都能接单', explanation: '请求分给五台网关，彼此相同的潜伏缺陷还未触发。' },
    { online: 4, title: '一台失效，流量转给其余四台', explanation: '请求只沿四条可用路径下发，每台分到的请求变多。' },
    { online: 2, stressed: true, title: '相同缺陷被触发，只剩两台', explanation: '高负载下又有两台失效，全部请求改走剩下两条路径。' },
    { online: 1, stressed: true, title: '最后一台接到全部流量', explanation: '所有请求都发往同一台，已超出它的额定容量。' },
    { online: 0, title: '五台都失效，切流失去作用', explanation: '已无可用路径，请求停在调度端，无法下发。' },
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

const figurePanel = `<figure class="incident-figure">
        <a href="${msFigure}" target="_blank" rel="noopener noreferrer" aria-label="查看微软最终报告第 7 页原图">
          <img src="${figureAsset}" alt="微软最终报告 Figure 1：北美网关健康状态逐渐恶化，红色异常和浅蓝色无数据的部分逐渐扩大。" />
        </a>
        <figcaption>
          <div class="mini-heading">北美网关 · Figure 1</div>
          <p class="caption">11 月 12 日，横轴为 UTC。红色＝异常；浅蓝＝无健康数据（网关无响应）。</p>
        </figcaption>
      </figure>`;

function ddosVisual(): string {
    const attackPaths = [
        'M 134 42 C 260 42 320 68 418 76',
        'M 134 92 C 258 92 316 110 418 116',
        'M 134 148 C 258 148 316 138 418 136',
        'M 134 198 C 260 198 320 170 418 164',
    ];
    const legitPaths = [
        'M 134 120 H 418',
        'M 588 120 H 810',
    ];
    return `<svg class="ddos-diagram" viewBox="0 0 980 240" role="img" aria-label="DDoS 边缘清洗动画：左侧大量红色异常请求与绿色正常请求同时涌入，中间 CDN 边缘节点拦截并清洗异常流量，仅放行正常请求回源站。">
      <!-- 左侧源头 -->
      <g class="tone-fault">
        <rect x="14" y="18" width="120" height="70" rx="5" fill="var(--fault-bg)" stroke="var(--fault)" stroke-width="1.6"/>
        <text x="74" y="48" text-anchor="middle" font-size="19" font-weight="700" fill="var(--fault)">异常流量</text>
        <text x="74" y="72" text-anchor="middle" font-size="15" fill="var(--fault)">海量垃圾请求</text>
      </g>
      <g class="tone-app">
        <rect x="14" y="96" width="120" height="48" rx="5" fill="var(--app-bg)" stroke="var(--app)" stroke-width="1.6"/>
        <text x="74" y="126" text-anchor="middle" font-size="19" font-weight="700" fill="var(--app)">正常用户</text>
      </g>
      <g class="tone-fault">
        <rect x="14" y="152" width="120" height="70" rx="5" fill="var(--fault-bg)" stroke="var(--fault)" stroke-width="1.6"/>
        <text x="74" y="182" text-anchor="middle" font-size="19" font-weight="700" fill="var(--fault)">异常流量</text>
        <text x="74" y="206" text-anchor="middle" font-size="15" fill="var(--fault)">分散涌向入口</text>
      </g>

      <!-- 轨道线 -->
      <g fill="none">
        ${attackPaths.map((d) => `<path d="${d}" class="ddos-attack-track"/>`).join('')}
        <path d="${legitPaths[0]}" class="ddos-legit-track"/>
        <path d="${legitPaths[1]}" class="ddos-legit-track"/>
        <path d="M 800 113 L 810 120 L 800 127" stroke="var(--app)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
      </g>

      <!-- 动态数据包：异常红菱形在盾牌边缘被拦截消散；正常绿圆点穿过盾牌到达源站 -->
      <g aria-hidden="true">
        ${attackPaths.map((d, i) => [0, 1, 2].map((k) => `<g class="ddos-packet ddos-packet--attack" style="--ddos-path: path('${d}'); --ddos-delay: ${i * 220 + k * 720}ms">
          <path d="M 0 -6.5 L 6.5 0 L 0 6.5 L -6.5 0 Z"/>
        </g>`).join('')).join('')}
        ${[0, 1, 2].map((k) => `<circle class="ddos-packet ddos-packet--legit-in" r="6" style="--ddos-path: path('${legitPaths[0]}'); --ddos-delay: ${k * 900}ms"/>`).join('')}
        ${[0, 1, 2].map((k) => `<circle class="ddos-packet ddos-packet--legit-out" r="6" style="--ddos-path: path('${legitPaths[1]}'); --ddos-delay: ${k * 900 + 380}ms"/>`).join('')}
        ${[76, 116, 136, 164].map((y, i) => `<g transform="translate(414 ${y})"><g class="ddos-block-burst" style="--ddos-delay: ${i * 220 + 620}ms">
          <path d="M -6 -6 L 6 6 M 6 -6 L -6 6"/>
        </g></g>`).join('')}
      </g>

      <!-- 中间 CDN 边缘清洗节点 -->
      <g class="tone-access">
        <rect x="422" y="34" width="166" height="172" rx="8" fill="var(--access-bg)" stroke="var(--access)" stroke-width="2.4"/>
        <g color="var(--access)">${outlineIcon('shield-lock', 491, 56, 28)}</g>
        <text x="505" y="112" text-anchor="middle" font-size="21" font-weight="700" fill="var(--access)">CDN 边缘节点</text>
        <text x="505" y="142" text-anchor="middle" font-size="16" fill="var(--muted)">分散吸收 · 限流清洗</text>
        <text x="505" y="172" text-anchor="middle" font-size="15" font-weight="600" fill="var(--fault)">× 拦截垃圾请求</text>
      </g>

      <!-- 右侧标签与源站 -->
      <text x="699" y="103" text-anchor="middle" font-size="16" font-weight="600" fill="var(--app)">仅放行合法回源</text>
      <g class="tone-app">
        <rect x="812" y="64" width="154" height="112" rx="6" fill="var(--app-bg)" stroke="var(--app)" stroke-width="2"/>
        <g color="var(--app)">${outlineIcon('server', 876, 82, 26)}</g>
        <text x="889" y="132" text-anchor="middle" font-size="21" font-weight="700" fill="var(--app)">源站受保护</text>
        <text x="889" y="158" text-anchor="middle" font-size="15" fill="var(--muted)">正常处理业务</text>
      </g>
    </svg>`;
}

function archCompareVisual(kind: 'monolith' | 'micro'): string {
    if (kind === 'monolith') {
        const entry = 'M 14 162 H 178';
        const routes = [
            { d: 'M 254 162 H 274 V 88 H 294', y: 88, label: '投票', sub: '校验、计票', cls: 'ac-mod--vote', badge: '× 跟着停机' },
            { d: 'M 254 162 H 294', y: 162, label: '留言', sub: '接收留言', cls: 'ac-mod--msg', badge: '× 跟着停机' },
            { d: 'M 254 162 H 274 V 236 H 294', y: 236, label: '发通知', sub: '处理消息', cls: 'ac-mod--notify', badge: '× 异常崩溃' },
        ];
        return `<svg class="arch-compare-svg arch-compare-svg--monolith" viewBox="0 0 540 310" role="img" aria-label="单体进程动画：一路流量进入同一个后端进程，由进程内路由分发到投票、留言、发通知模块。当发通知模块崩溃时，先震动报错，随后整个进程崩溃停机，入口拒绝后续请求。">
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
              <text class="ac-frame-title" x="164" y="44">同一个后端进程 · 单一入口</text>
              <text class="ac-crash-badge" x="164" y="44">× 发通知崩溃 → 整个进程停机</text>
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
        { d: 'M 200 162 H 254', y: 162, title: '留言进程', sub: '接收留言', cls: 'ac-proc--msg', failed: false },
        { d: 'M 200 162 H 224 V 250 H 254', y: 250, title: '通知进程', sub: '处理消息', cls: 'ac-proc--notify', failed: true },
    ];
    return `<svg class="arch-compare-svg arch-compare-svg--micro" viewBox="0 0 540 310" role="img" aria-label="微服务进程动画：一路流量经入口路由分发到三个独立进程。通知进程故障时仅该分支受阻，投票进程与留言进程照常接单。">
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
    // P22
    teaching({
        title: '同样一份文件，非得每次都回源站拿吗？', chapter: 4,
        arch: [
            { stage: 'S5', focus: ['frontend', 'network', 'ingress', 'static-origin'], label: '跨区访问同一台源站，远端用户加载慢' },
            { stage: 'S5', focus: ['frontend', 'network', 'ingress', 'static-origin'], label: '各地用户都远程找同一台源站' },
            { stage: 'S6', focus: ['frontend', 'cdn', 'media-origin', 'frontend-cdn', 'cdn-media-origin'], label: '把可复用内容放到离用户更近的边缘节点' },
        ],
        body: `<div class="stack cdn-intro-stage" data-step-still>
          <div class="cdn-intro-top">
            <figure class="cdn-meme"><img src="${cdnAustraliaMeme}" width="515" height="640" alt="面试梗图：网页在澳大利亚加载 80 毫秒，在印度加载 600 毫秒，回答说把用户送到澳大利亚。" /></figure>
            <div class="cdn-diagram-wrap">
              ${stepOnly(0, '<p class="visual-label">先想想：如果遇到图里的情况，你会怎么解决？</p>', { reserve: true })}
              ${stepOnly(1, '<p class="visual-label">三地都直连远端源站：路远易白屏、源站先吃紧</p>')}
              ${stepOnly(2, '<p class="visual-label">加入 CDN（内容分发网络）：先问附近边缘节点</p>')}
              ${cdnVisual()}
            </div>
          </div>
          <div class="cdn-usecases">
            ${tile('前端页面资源', 'HTML / CSS / JS 几乎不变', 'client', 'file-code')}
            ${tile('大包体与视频', '《原神》包体、图片、视频', 'data', 'video')}
            ${tile('低时效 API', '榜单、公告等短时可缓存数据', 'access', 'api')}
          </div>
          <div class="cdn-takeaway">${note('先把不怎么变的流量挡在源站之外：缩短路程、省下源站带宽。')}</div>
        </div>`,
        notes: `<p><strong>35:00–37:00｜</strong>分三步展开：① 先全区抛出澳洲面试梗图：“网页在澳大利亚 80ms、印度 600ms，怎么改？”留 10 秒问大家有什么解法。② 点下一步，梗图平滑缩回左侧，亮出三地直连源站的问题与三类可复用场景（前后端分离后的静态前端、《原神》几十 GB 包体与视频、低时效 API）。③ 再点下一步，加入 CDN 边缘缓存：命中就近返回，未命中才回源。地名仅用来展示地理分布。</p>`,
    }),
    // P23
    teaching({
        title: 'CDN 能兜住什么，又兜不住什么？', chapter: 4,
        arch: { stage: 'S6', focus: ['frontend', 'cdn', 'frontend-cdn', 'ingress', 'backend'], label: 'CDN 挡在前面；动态裁决仍回源站' },
        body: `<div class="stack">
          <div class="ddos-box">
            <p class="visual-label">有人发起 DDoS 攻击怎么办？</p>
            <p><strong>DDoS（分布式拒绝服务）</strong>：攻击者控制大量设备，同时向入口灌入海量垃圾请求，企图占满带宽或计算资源，让正常用户进不来。</p>
            ${ddosVisual()}
          </div>
          <div class="cdn-limits">
            ${tile('CDN 能替你扛的', '静态文件、大文件下载、可缓存数据，以及边缘清洗一部分攻击流量', 'access')}
            ${tile('仍必须回源站的', '投票提交、登录鉴权、扣款等需要后端实时裁决与写库的操作', 'app')}
          </div>
        </div>`,
        notes: `<p><strong>37:00–39:00｜</strong>引出 DDoS（Distributed Denial of Service，分布式拒绝服务）：攻击者操控很多机器同时发垃圾请求把入口堵死。CDN 分布在各地、带宽大，可以在边缘先吸收、限流、过滤掉一部分异常流量，并隐藏源站真实地址；但遇到超大流量、绕过 CDN 直打源站 IP，或打向无法缓存的动态接口时，并不能靠 CDN 一劳永逸。</p><p>明确边界：投票提交、登录鉴权、扣款等必须回源站由后端实时裁决。过渡：静态和可缓存流量分走了，剩下的动态投票请求还是多到一台后端忙不过来，靠多跑几台加负载均衡怎么扛、坏一台又怎么接住？</p>`,
    }),
    // P24
    teaching({
        title: '坏一台，剩下的机器能接住吗？', chapter: 4, layout: 'demo',
        arch: { stage: 'S7', focus: ['load-balancer', 'backend-replicas', 'load-balancer-backend-replicas'], label: '负载均衡把请求分给多个后端' },
        body: `<div class="stack" data-step-still>
          <p class="visual-label">案例：多台投票后端分担请求与故障转移</p>
          ${failover.map((frame, i) => stepOnly(i, distribution('投票实例', backendCount, frame))).join('')}
          <p class="caption">圆点是下发的请求，红色菱形是未获响应的请求。负荷条中线是单台额定容量。</p>
        </div>`,
        notes: `<p><strong>39:00–41:00｜</strong>先用一句话带过扩容：单台动态后端扛不住，就多跑几份（横向扩展），前面放负载均衡把请求分摊出去，票数仍写进同一份共享数据库。再依次点：三台正常 → 一台停止响应但尚未摘除 → 健康检查摘除、剩余健康实例接管新请求。</p><p>问“用户一定完全无感吗？”不一定：已经发到坏节点的请求可能失败；并且要有余量才能接手；后端扩容也不等于数据库自动扩容。</p>`,
    }),
    // P25
    teaching({
        title: '单体与微服务，差别在进程边界', chapter: 4,
        arch: { stage: 'S8', focus: ['business-services', 'load-balancer-business-services'], label: '把不同职责放进可独立部署的服务' },
        body: `<div class="stack" data-step-still>
          <div class="arch-compare-head">
            ${stepOnly(0, '<p class="visual-label">① 正常运行时：请求由统一入口路由到各功能模块</p>')}
            ${stepOnly(1, '<p class="visual-label fault-text">② 发通知发生异常崩溃：单体整进程停机，微服务只停通知进程</p>')}
          </div>
          ${compare(
              `<div class="mini-heading">单体</div>
              ${archCompareVisual('monolith')}
              <p class="caption">所有功能跑在同一个进程里，局部崩溃会拖垮整个服务。</p>`,
              `<div class="mini-heading">微服务</div>
              ${archCompareVisual('micro')}
              <p class="caption">各功能跑在独立进程中，可以各自发布、局部隔离。</p>`,
          )}
          <p class="caption">B 站稿件生产：大单体 → 分层架构 → 微服务。</p>
        </div>`,
        source: sourceLink(qcon, 'QCon 上海 2024 · B 站稿件生产架构演进'),
        notes: `<p><strong>41:00–43:00｜</strong>先停在正常运行帧：左边单体是一路请求进入同一进程、由进程内路由分发到投票/留言/发通知；右边微服务是一路请求经入口路由分别发往三个独立进程。推进到故障帧：先是「发通知」异常崩溃并震动，左边立刻连带整个后端进程停机、入口拒接后续请求；右边只有通知进程故障，投票与留言照常接单。</p><p>口头可留十秒判断：必须等到通知发完，才告诉用户投票成功吗？若投票同步等待通知，故障仍可传回；拆分也会带来网络通信、联调与运维成本。QCon 例子是稿件生产系统的公开演进，不是 B 站全站拓扑。</p>`,
    }),
    // P26
    teaching({
        title: '服务拆开了，谁来给页面拼数据？', chapter: 4, layout: 'interactive',
        arch: [
            { stage: 'S8', focus: ['browser', 'business-services'], label: '业务已拆分，客户端直接找各服务' },
            { stage: 'S9', focus: ['ingress', 'api-adapter', 'business-services'], label: '经 API 网关统一接入并聚合数据' },
        ],
        body: `<div class="stack api-gateway-slide">
          <p class="visual-label">同一个视频页需要账号、稿件、评论</p>
          ${compare(
              `<div class="mini-heading">客户端直接请求</div>${apiRoute(false)}
                <p class="caption">手机分别调用，再自己拼结果。</p>`,
              `<div class="mini-heading">引入 API 网关</div>
                <div class="api-reveal">
                  ${stepOnly(0, `<p class="caption">能不能让同一个请求拿到页面需要的数据？</p>`)}
                  ${revealAt(1, `${apiRoute(true)}<p class="caption">客户端只对接统一入口，由网关转发、鉴权并聚合数据。</p>`, { reserve: true })}
                </div>`,
          )}
        </div>`,
        source: sourceLink(bilibiliApi, 'B 站工程分享 · API 网关从 0 到 1 的演进'),
        notes: `<p><strong>43:00–44:30｜</strong>先停在直连状态：三个服务、三个请求，手机挨个调用再自己拼结果，太繁琐。推进到 API 网关：由 API 网关统一接入、转发、做鉴权与限流，并按页面需要把账号、稿件、评论等数据聚合好再返回。</p><p>示意对照不是内部拓扑。收束：终端不必了解所有内部依赖，但更多流量会依赖这一层统一入口。</p>`,
    }),
    // P28
    teaching({
        title: 'B 站 2021：业务拆开，共享入口仍会故障', chapter: 4, layout: 'case',
        arch: { stage: 'S9', focus: ['ingress', 'load-balancer', 'ingress-load-balancer', 'business-services'], status: { 'load-balancer': 'offline' }, label: '故障发生在共享接入层，不是各业务同时出错' },
        body: `<div class="stack">
          <p class="visual-label">2021 年 7 月 13 日 · 共享接入层故障</p>
          ${flow(
              tile('特殊发布模式', '一个实例权重短暂变为字符串 “0”', 'app', 'server'),
              tile('停止条件失效', '代码未把字符串 “0” 当作数值 0', 'fault', 'code'),
              tile('接入层卡住', '调度陷入死循环，相关 CPU 达 100%', 'fault', 'network'),
          )}
          ${note('入口处理不了请求，下游业务即使没有各自出错，用户也可能访问不到。')}
        </div>`,
        source: sourceLink(bilibiliIncident, '哔哩哔哩技术《2021.07.13 我们是这样崩的》（授权转载）'),
        notes: `<p><strong>约 40 秒｜</strong>对照图里的负载均衡：特殊发布产生字符串形式的零权重，算法没按数值零退出，进入异常循环，主机房共享接入层无法正常处理请求。只讲机制，不展示 Lua 或复现步骤。</p><p>多活帮助一些核心功能较早恢复，不是所有业务都立即恢复。过渡：如果故障后的自动转移把压力送到了具有相同缺陷的机器，会怎样？</p>`,
    }),
    // P29
    teaching({
        title: 'Microsoft 365：三个条件撞上一个潜伏缺陷', chapter: 4, layout: 'case',
        arch: { stage: 'S9', focus: ['ingress', 'load-balancer', 'business-services'], status: { ingress: 'degraded' }, label: '压力集中到共享接入层' },
        body: `<div class="stack">
          <p class="visual-label">2026 年 11 月 12–13 日 · 主要影响 Exchange Online</p>
          ${tile('潜伏缺陷', '7 月起部署的 Windows 更新在特定网关配置下引入锁竞争', 'fault')}
          <div class="mini-heading">11 月 12 日，三个条件叠加</div>
          <div class="incident-factors">
            ${tile('流量转入', '01:07 UTC 美东 Teams 路由问题触发切流', 'net')}
            ${tile('余量变少', '例行维护时近 14% 容量离线', 'net')}
            ${tile('需求上升', '北美工作日访问高峰到来', 'net')}
          </div>
          ${note('并发操作争抢同一把锁，网关耗尽计算资源，开始失去响应。')}
        </div>`,
        source: sourceLink(`${msReport}#page=6`, '微软最终事故报告 · EX1550543 / MO1550821，第 6–8 页（公开镜像）'),
        notes: `<p><strong>诱因不等于根因。</strong>7 月起部署的是 Windows 更新，问题出在特定网关配置；11 月的切流、维护和流量高峰叠加，才将潜伏锁竞争放大。近 14% 是例行维护时的容量口径，不是此刻用户的失败比例。</p><p>用一句话解释锁竞争：“多个人等着用同一把钥匙”。别说 Teams 自己出了并发故障；这里的路由问题是触发因素之一。下一页演示触发后为什么继续扩大。</p>`,
    }),
    // P30
    teaching({
        title: '自动切流，为什么把故障越推越远？', chapter: 4, layout: 'demo',
        arch: [
            { stage: 'S9', focus: cascadeFocus, label: '接入层正常' },
            cascadeDegraded, cascadeDegraded, cascadeDegraded,
            { stage: 'S9', focus: cascadeFocus, status: { 'load-balancer': 'offline' }, label: '接入层无节点可接手' },
        ],
        body: `<div class="stack" data-step-still>
          <p class="visual-label">案例：五台网关分摊流量</p>
          ${cascade.map((frame, i) => stepOnly(i, distribution('网关', gatewayCount, frame))).join('')}
          <p class="caption">假设流量不变、均分给存活节点；负荷条中线是单台额定容量，百分比不是 CPU 使用率。</p>
        </div>`,
        source: sourceLink(`${msReport}#page=6`, '微软最终事故报告 · 扩散机制见第 6–8 页（公开镜像）'),
        notes: `<p><strong>五帧只演因果：</strong>5 台正常 → 1 台失效 → 剩余节点接手后陆续触发相同缺陷 → 更少节点承担更多请求 → 无节点可接手。这里假设总需求等于两台额定容量，40%、50%、100%、200% 分别是理论分摊需求，不是实测，也不表示超过某个固定阈值必然失效。</p><p>联系微软报告：先区内、再跨区转移；其他区域同样存在缺陷。部分节点重启后接到积压流量，又失去响应。对照上一例投票后端故障转移：那次有健康且有余量的接手方，这次没有这样的保证。</p>`,
    }),
    // P31
    teaching({
        title: '冗余为什么不等于可靠性？', chapter: 4, layout: 'case',
        arch: { stage: 'S9', focus: ['ingress', 'load-balancer', 'api-adapter', 'business-services'], label: '看共享依赖，也看接手容量和恢复路径' },
        body: `<div class="stack incident-panel">
          ${figurePanel}
          <div aria-label="事故时间线" class="incident-timeline">
            <div><div class="mini-heading">11 月 12 日 16:20 UTC</div><p class="caption">客户影响窗口起点。</p></div>
            <div><div class="mini-heading">随后扩散</div><p class="caption">区内转移后，切流到其他区域。</p></div>
            <div><div class="mini-heading">11 月 13 日 16:10 UTC</div><p class="caption">客户影响窗口结束。</p></div>
          </div>
          ${note('冗余能应对独立故障，但不能天然消除共同故障原因。')}
        </div>`,
        source: sourceLink(msFigure, 'Microsoft · 2026-11-20 最终报告，Figure 1（公开镜像，第 7 页）'),
        notes: `<p><strong>到 47:30 切媒体。</strong>有原图才指原图，否则只提示链接。图记录 11 月 12 日北美网关机器健康，横轴可见刻度 16:15–17:45 UTC。绿为健康、红为异常、灰为不在服务、浅蓝为没有健康指标数据（报告图注解释为无响应）。报告第 8 页称后续低谷北美网关服务器超过 80% 无响应；不可从图读出这个数，也不是全球服务、用户或邮件的比例。</p><p>主要影响 Exchange Online 并波及相关功能。11 月 12 日 16:20 到 11 月 13 日 16:10 UTC 是客户影响窗口；随后仍在监控和处理积压邮件，11 月 14 日 04:15 UTC 才正式宣告解决。已存客户数据未受影响；排队的企业邮件最终全部送达，部分发往长期不活跃个人邮箱的邮件超期退回。</p><p>结论：用贴近生产的负荷压测切流，给接手侧留余量、控流量，并演练恢复。超时时只讲结论，再切媒体。${sourceLink(`${msReport}#page=2`, '影响范围与邮件：第 2–3 页')} · ${sourceLink(`${msReport}#page=5`, '影响窗口：第 5 页')} · ${sourceLink(`${msReport}#page=8`, '北美低谷：第 8 页')}</p>`,
    }),
];
