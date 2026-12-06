/* === 累进架构：结构、讲解焦点、运行状态相互独立 === */
import { outlineIcon, type OutlineIcon } from './_icons.js';
export type Stage = 'hook' | 'S0' | 'S1' | 'S2' | 'S3' | 'S4' | 'S5a' | 'S5' | 'S6' | 'S7' | 'S8' | 'S9';
export interface Architecture {
    stage: Stage;
    focus?: string[];
    status?: Record<string, 'offline' | 'degraded'>;
    label?: string;
    omit?: string[];
    traceOnEnter?: boolean;
    directHttp?: boolean;
}

type Point = readonly [number, number];
type Tone = 'client' | 'net' | 'access' | 'app' | 'data';
type Layer = 0 | 1 | 2 | 3 | 4;
const stages: Stage[] = ['hook', 'S0', 'S1', 'S2', 'S3', 'S4', 'S5a', 'S5', 'S6', 'S7', 'S8', 'S9'];
const stageNames: Record<Stage, string> = {
    hook: '开场 · 两台设备', S0: '本地网页', S1: '静态 Web 服务', S2: '动态 Web 应用', S3: '持久化数据',
    S4: '局域网访问', S5a: '域名与公网', S5: '公网部署', S6: '边缘分发 · CDN', S7: '横向扩展', S8: '拆分业务服务', S9: '统一 API 接入',
};
const layers = ['用户设备', '网络', '接入层', '应用层', '数据与内容'];
const order = (stage: Stage) => stages.indexOf(stage);
const inStage = (stage: Stage, since: Stage, until?: Stage) => order(stage) >= order(since) && (!until || order(stage) <= order(until));
const publicNet = (stage: Stage) => order(stage) >= order('S5a');

interface NodeSpec {
    text: string;
    layer: Layer;
    tone: Tone;
    narrow: Point;
    wide: Point;
    width: number;
    first: Stage;
    last?: Stage;
}
// 完整系统的窄版坐标，以及独立的横向全景坐标。早期阶段用下方的紧凑布局。
const nodes = {
    phone:                 { text: '手机投票', layer: 0, tone: 'client', narrow: [325, 61], wide: [145, 185], width: 180, first: 'hook', last: 'hook' },
    'phone-peer':          { text: '大屏统计', layer: 0, tone: 'client', narrow: [325, 397], wide: [145, 360], width: 180, first: 'hook', last: 'hook' },
    browser:               { text: '浏览器', layer: 0, tone: 'client', narrow: [325, 61], wide: [145, 235], width: 180, first: 'S0' },
    frontend:              { text: '前端程序', layer: 0, tone: 'client', narrow: [325, 129], wide: [145, 328], width: 180, first: 'S1' },
    network:               { text: '局域网', layer: 1, tone: 'net', narrow: [325, 222], wide: [465, 328], width: 180, first: 'S4' },
    dns:                   { text: 'DNS 解析', layer: 1, tone: 'net', narrow: [126, 228], wide: [465, 188], width: 155, first: 'S5a' },
    'local-file':          { text: '本机 HTML 文件', layer: 4, tone: 'data', narrow: [130, 612], wide: [1604, 510], width: 180, first: 'S0', last: 'S4' },
    ingress:               { text: 'HTTPS 入口 / 反代', layer: 2, tone: 'access', narrow: [325, 304], wide: [793, 328], width: 220, first: 'S5' },
    'load-balancer':       { text: '负载均衡', layer: 2, tone: 'access', narrow: [325, 377], wide: [793, 412], width: 180, first: 'S7' },
    'api-adapter':         { text: 'API 网关 / BFF', layer: 2, tone: 'access', narrow: [325, 454], wide: [793, 496], width: 200, first: 'S9' },
    'static-origin':       { text: '静态文件服务', layer: 3, tone: 'app', narrow: [130, 527], wide: [1208, 188], width: 180, first: 'S1' },
    backend:               { text: '投票后端', layer: 3, tone: 'app', narrow: [325, 527], wide: [1208, 496], width: 180, first: 'S2', last: 'S6' },
    'backend-replicas':    { text: '多个后端实例', layer: 3, tone: 'app', narrow: [325, 527], wide: [1208, 496], width: 180, first: 'S7', last: 'S7' },
    'business-services':   { text: '业务服务群', layer: 3, tone: 'app', narrow: [325, 527], wide: [1208, 496], width: 180, first: 'S8' },
    database:              { text: '数据库', layer: 4, tone: 'data', narrow: [325, 612], wide: [1604, 496], width: 180, first: 'S3' },
    cdn:                   { text: 'CDN 边缘节点', layer: 2, tone: 'access', narrow: [558, 310], wide: [793, 99], width: 176, first: 'S6' },
    'media-origin':        { text: '内容 / 媒体源站', layer: 4, tone: 'data', narrow: [558, 612], wide: [1604, 99], width: 196, first: 'S6' },
} satisfies Record<string, NodeSpec>;
type NodeId = keyof typeof nodes;
const nodeIcons: Record<NodeId, OutlineIcon> = {
    phone: 'device-mobile', 'phone-peer': 'device-desktop', browser: 'browser', frontend: 'code', network: 'world', dns: 'search',
    'local-file': 'file-code', ingress: 'shield-lock', 'load-balancer': 'network', 'api-adapter': 'api', 'static-origin': 'file-code',
    backend: 'server', 'backend-replicas': 'server', 'business-services': 'server', database: 'database', cdn: 'cloud', 'media-origin': 'video',
};
type Port = 'top' | 'right' | 'bottom' | 'left';
type Route = readonly [Port, readonly Point[], Port];
interface Edge { from: NodeId; to: NodeId; first: Stage; last?: Stage; narrow?: Route; wide?: Route; dashed?: boolean; }
const edges: Edge[] = [
    { from: 'browser', to: 'local-file', first: 'S0', last: 'S0' },
    { from: 'browser', to: 'frontend', first: 'S1' },
    { from: 'frontend', to: 'static-origin', first: 'S1', last: 'S3', narrow: ['left', [[130, 129]], 'top'] },
    { from: 'frontend', to: 'backend', first: 'S2', last: 'S3' },
    { from: 'static-origin', to: 'local-file', first: 'S1', last: 'S4' },
    { from: 'frontend', to: 'network', first: 'S4', wide: ['right', [], 'left'] },
    { from: 'frontend', to: 'dns', first: 'S5a', narrow: ['left', [[126, 129]], 'top'], wide: ['right', [[300, 328], [300, 188]], 'left'], dashed: true },
    { from: 'network', to: 'backend', first: 'S4', last: 'S5a' },
    { from: 'network', to: 'static-origin', first: 'S4', last: 'S5a', narrow: ['bottom', [[325, 265], [130, 265]], 'top'] },
    { from: 'network', to: 'ingress', first: 'S5', wide: ['right', [], 'left'] },
    { from: 'ingress', to: 'static-origin', first: 'S5', narrow: ['left', [[130, 304]], 'top'], wide: ['right', [[1025, 328], [1025, 188]], 'left'] },
    { from: 'ingress', to: 'backend', first: 'S5', last: 'S6' },
    { from: 'backend', to: 'database', first: 'S3', last: 'S6' },
    { from: 'ingress', to: 'load-balancer', first: 'S7' },
    { from: 'load-balancer', to: 'backend-replicas', first: 'S7', last: 'S7' },
    { from: 'backend-replicas', to: 'database', first: 'S7', last: 'S7' },
    { from: 'load-balancer', to: 'business-services', first: 'S8', last: 'S8' },
    { from: 'load-balancer', to: 'api-adapter', first: 'S9' },
    { from: 'api-adapter', to: 'business-services', first: 'S9', wide: ['right', [], 'left'] },
    { from: 'business-services', to: 'database', first: 'S8', wide: ['right', [], 'left'] },
    { from: 'frontend', to: 'cdn', first: 'S6', narrow: ['right', [[558, 129]], 'top'], wide: ['right', [[288, 328], [288, 99]], 'left'] },
    { from: 'cdn', to: 'media-origin', first: 'S6', wide: ['right', [], 'left'], dashed: true },
];

const defaultRoute: Route = ['bottom', [], 'top'];
function roundedPath(points: readonly Point[]): string {
    const move = ([x, y]: Point) => `${x} ${y}`;
    const toward = (from: Point, to: Point, limit: number): Point => {
        const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
        const weight = length ? Math.min(limit, length / 2) / length : 0;
        return [from[0] + (to[0] - from[0]) * weight, from[1] + (to[1] - from[1]) * weight];
    };
    return `M${move(points[0])}${points.slice(1, -1).map((bend, i) =>
        ` L${move(toward(bend, points[i], 13))} Q${move(bend)} ${move(toward(bend, points[i + 2], 13))}`).join('')} L${move(points[points.length - 1])}`;
}
const nodeHeight = 48;
const faultHeight = 72;
const faultExtraWidth = 16;
// The column remains the same canvas; each teaching phase uses the room it actually has.
const layoutByStage: Partial<Record<Stage, Partial<Record<NodeId, Point>>>> = {
    hook: { phone: [332, 168], 'phone-peer': [332, 470] },
    S0: { browser: [332, 174], 'local-file': [332, 418] },
    S1: { browser: [360, 98], frontend: [360, 227], 'static-origin': [250, 371], 'local-file': [250, 530] },
    S2: { browser: [458, 94], frontend: [458, 222], 'static-origin': [162, 385], 'local-file': [162, 550], backend: [458, 385] },
    S3: { browser: [458, 94], frontend: [458, 218], 'static-origin': [162, 374], 'local-file': [162, 525], backend: [458, 374], database: [458, 525] },
    S4: { browser: [412, 64], frontend: [412, 151], network: [412, 265], 'static-origin': [155, 421], backend: [412, 421], 'local-file': [155, 565], database: [412, 565] },
    S5a: { browser: [412, 64], frontend: [412, 151], network: [412, 265], dns: [155, 265], 'static-origin': [155, 421], backend: [412, 421], database: [412, 565] },
    S5: { browser: [420, 67], frontend: [420, 150], network: [420, 238], dns: [160, 238], ingress: [420, 333], 'static-origin': [160, 477], backend: [420, 477], database: [420, 595] },
    S6: { browser: [325, 58], frontend: [325, 130], network: [325, 215], dns: [128, 215], ingress: [325, 304], cdn: [558, 304], 'static-origin': [127, 477], backend: [325, 477], database: [325, 603], 'media-origin': [558, 603] },
    S7: { browser: [325, 58], frontend: [325, 130], network: [325, 215], dns: [128, 215], ingress: [325, 304], cdn: [558, 304], 'load-balancer': [325, 394], 'static-origin': [127, 505], 'backend-replicas': [325, 505], database: [325, 603], 'media-origin': [558, 603] },
    S8: { browser: [325, 58], frontend: [325, 130], network: [325, 215], dns: [128, 215], ingress: [325, 304], cdn: [558, 304], 'load-balancer': [325, 394], 'static-origin': [127, 505], 'business-services': [325, 505], database: [325, 603], 'media-origin': [558, 603] },
    S9: { browser: [325, 58], frontend: [325, 130], network: [325, 215], dns: [128, 215], ingress: [325, 304], cdn: [558, 304], 'load-balancer': [325, 380], 'api-adapter': [325, 454], 'static-origin': [127, 522], 'business-services': [325, 522], database: [325, 603], 'media-origin': [558, 603] },
};
const earlyDiagram = (stage: Stage) => inStage(stage, 'S0', 'S3');
// Use the available height without stretching glyphs, icons or text.
const narrowY = (y: number) => Math.round(y * 1.13);
function position(id: NodeId, stage: Stage, wide: boolean): Point {
    if (wide) return nodes[id].wide;
    const [x, y] = layoutByStage[stage]?.[id] ?? nodes[id].narrow;
    return [x, narrowY(y)];
}
function size(id: NodeId, stage: Stage, wide: boolean, fault: boolean): Point {
    const extra = wide ? 55 : stage === 'hook' ? 188 : stage === 'S0' ? 140 : stage === 'S1' ? 106 : earlyDiagram(stage) ? 72 : inStage(stage, 'S4', 'S5') ? 32 : 0;
    const normalHeight = !wide && stage === 'hook' ? 82 : !wide && earlyDiagram(stage) ? 58 : nodeHeight;
    return [nodes[id].width + extra + (fault ? faultExtraWidth : 0), fault ? Math.max(faultHeight, normalHeight + 24) : normalHeight];
}

export function architecture({ stage, focus = [], status = {}, label, omit = [], traceOnEnter, directHttp }: Architecture, wide = false): string {
    const nodeIds = (Object.keys(nodes) as NodeId[]).filter((id) => {
        const n: NodeSpec = nodes[id];
        return !omit.includes(id) && inStage(stage, n.first, n.last);
    });
    const visible = new Set(nodeIds);
    const port = (id: NodeId, kind: Port): Point => {
        const [x, y] = position(id, stage, wide);
        const [w, h] = size(id, stage, wide, Boolean(status[id]));
        const ports: Record<Port, Point> = { top: [x, y - h / 2], right: [x + w / 2, y], bottom: [x, y + h / 2], left: [x - w / 2, y] };
        return ports[kind];
    };
    const activeLayers = new Set(nodeIds.map((id) => nodes[id].layer));
    const title = label ?? (stage === 'hook' ? stageNames.hook : `${stage} · ${stageNames[stage]}`);
    const layerMarks = layers.map((name, i) => {
        if (!activeLayers.has(i as Layer) || stage === 'hook') return '';
        if (stage === 'S0' && !wide) return i === 0 ? `<text class="arch-layer" x="332" y="${narrowY(122)}" text-anchor="middle">用户设备</text>` : '';
        if (wide) {
            const x = [145, 465, 793, 1208, 1604][i];
            return `<text class="arch-layer" x="${x}" y="35" text-anchor="middle">0${i + 1} / ${name}</text>`;
        }
        const tierNodes = nodeIds.filter((id) => nodes[id].layer === i);
        const y = Math.min(...tierNodes.map((id) => port(id, 'top')[1])) - 9;
        return `<text class="arch-layer" x="18" y="${y}">${name}</text>`;
    }).join('');
    const visibleEdges = edges.filter((e) => visible.has(e.from) && visible.has(e.to) && inStage(stage, e.first, e.last));
    if (directHttp && stage === 'S1' && !wide && visible.has('browser') && visible.has('static-origin')) {
        visibleEdges.push({ from: 'browser', to: 'static-origin', first: 'S1' });
    }
    const paths = visibleEdges
        .sort((a, b) => Number(focus.includes(`${a.from}-${a.to}`)) - Number(focus.includes(`${b.from}-${b.to}`)))
        .map((e) => {
            const id = `${e.from}-${e.to}`;
            let [fromPort, via, toPort] = (wide ? e.wide : e.narrow) ?? defaultRoute;
            if (!wide) {
                const [sx, sy] = position(e.from, stage, false);
                const [tx] = position(e.to, stage, false);
                if (id === 'network-static-origin') {
                    const branchY = sy + 51;
                    [fromPort, via, toPort] = ['bottom', [[sx, branchY], [tx, branchY]], 'top'];
                } else if (stage === 'S1' && (id === 'frontend-static-origin' || id === 'browser-static-origin')) {
                    const branchY = sy + 62;
                    [fromPort, via, toPort] = ['bottom', [[sx, branchY], [tx, branchY]], 'top'];
                } else if (id === 'frontend-static-origin' || id === 'browser-static-origin' || id === 'frontend-dns' || id === 'ingress-static-origin') {
                    [fromPort, via, toPort] = ['left', [[tx, sy]], 'top'];
                } else if (id === 'frontend-cdn') {
                    [fromPort, via, toPort] = ['right', [[tx, sy]], 'top'];
                }
            }
            const points = [port(e.from, fromPort), ...via, port(e.to, toPort)];
            // 独立、显式的空心箭头，不用全局 marker id，以免幻灯片之间重名。
            const d = roundedPath(points);
            const [x, y] = points[points.length - 1];
            const [px, py] = points[points.length - 2];
            const a = Math.atan2(y - py, x - px);
            const arm = (offset: number) => `${x - 9 * Math.cos(a + offset)} ${y - 9 * Math.sin(a + offset)}`;
            const blocked = status[id] === 'offline' || status[e.from] === 'offline' || status[e.to] === 'offline';
            const bx = x - 22 * Math.cos(a);
            const by = y - 22 * Math.sin(a);
            return `<g data-edge="${id}" class="arch-edge${focus.includes(id) ? ' is-focus' : ''}${e.dashed ? ' is-dashed' : ''}${blocked ? ' is-blocked' : ''}"><path class="arch-line" d="${d}"${e.dashed || blocked ? '' : ' pathLength="1"'}/>${blocked ? `<path d="M${bx - 6} ${by - 6}l12 12m0 -12-12 12"/>` : `<path d="M${arm(.56)} L${x} ${y} L${arm(-.56)}"/>`}</g>`;
        }).join('');
    const glyphs = nodeIds.map((id) => {
        const n = nodes[id];
        const [x, y] = position(id, stage, wide);
        const state = status[id];
        const [w, h] = size(id, stage, wide, Boolean(state));
        const left = -w / 2;
        const strong = focus.includes(id);
        const text = id === 'network' && publicNet(stage) ? '公网网络' : n.text;
        return `<g class="arch-node tone-${n.tone}${strong ? ' is-focus' : ''}${state ? ' has-fault' : ''}" data-node="${id}" transform="translate(${x},${y})">
          <rect x="${left}" y="${-h / 2}" width="${w}" height="${h}" rx="3"/>
          ${outlineIcon(nodeIcons[id], left + (stage === 'hook' ? 23 : 10), stage === 'hook' ? -21 : -11, stage === 'hook' ? 42 : 22)}
          <text x="12" y="${state ? -7 : 7}" text-anchor="middle">${text}</text>
          ${state ? `<text class="arch-fault-label" y="19" text-anchor="middle">${state === 'offline' ? '× 不可用' : '! 异常'}</text>` : ''}
        </g>`;
    }).join('');
    const [hookX, hookTop] = stage === 'hook' ? port('phone', 'bottom') : [0, 0];
    const hookBottom = stage === 'hook' ? port('phone-peer', 'top')[1] : 0;
    const hookCenter = (hookTop + hookBottom) / 2;
    const hook = stage === 'hook' ? `<path class="arch-question-line" d="M${hookX} ${hookTop}V${hookCenter - 48} M${hookX} ${hookCenter + 48}V${hookBottom}"/>
      <text class="arch-question" x="${hookX}" y="${hookCenter}" text-anchor="middle" dominant-baseline="central">?</text>` : '';
    const hasDashed = visibleEdges.some((edge) => edge.dashed);
    const key = hasDashed || Object.keys(status).length ? `<div class="arch-key"><span>— 请求</span>${hasDashed ? '<span>┄ DNS 查询 / 回源</span>' : ''}${Object.keys(status).length ? '<span class="fault-text">× 故障</span>' : ''}</div>` : '';
    const faultSignature = Object.entries(status).sort(([a], [b]) => a.localeCompare(b)).map(([id, state]) => `${id}:${state}`).join(' ');
    return `<figure class="architecture${wide ? ' architecture--wide' : ''}" data-stage="${stage}" data-faults="${faultSignature}"${traceOnEnter ? ' data-trace-on-enter' : ''}>
      <figcaption><span>系统地图</span><strong>${title}</strong></figcaption>
      <svg viewBox="${wide ? '0 0 1750 555' : '0 0 665 720'}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${title}：${nodeIds.map((id) => id === 'network' && publicNet(stage) ? '公网网络' : nodes[id].text).join('、')}">${layerMarks}${hook}${paths}${glyphs}</svg>
      ${key}
    </figure>`;
}
