/* === 累进架构：结构、讲解焦点、运行状态相互独立 === */
export type Stage = 'hook' | 'S0' | 'S1' | 'S2' | 'S3' | 'S4' | 'S5a' | 'S5' | 'S6' | 'S7' | 'S8' | 'S9';
export interface Architecture {
    stage: Stage;
    focus?: string[];
    status?: Record<string, 'offline' | 'degraded'>;
    label?: string;
    omit?: string[];
}

type Point = readonly [number, number];
type Tone = 'client' | 'net' | 'access' | 'app' | 'data';
type Layer = 0 | 1 | 2 | 3 | 4;
const stages: Stage[] = ['hook', 'S0', 'S1', 'S2', 'S3', 'S4', 'S5a', 'S5', 'S6', 'S7', 'S8', 'S9'];
const stageNames: Record<Stage, string> = {
    hook: '开场 · 两台设备', S0: '本地网页', S1: '静态 Web 服务', S2: '动态 Web 应用', S3: '持久化数据',
    S4: '局域网访问', S5a: '域名与公网', S5: '公网部署', S6: '横向扩展', S7: '拆分业务服务', S8: '统一 API 接入', S9: '内容分发',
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
// 同一角色的三种形态共用坐标；各阶段不重新布局。全景仅替换坐标表。
const nodes = {
    phone:                 { text: '手机投票', layer: 0, tone: 'client', narrow: [325, 61], wide: [145, 185], width: 180, first: 'hook', last: 'hook' },
    'phone-peer':          { text: '大屏统计', layer: 0, tone: 'client', narrow: [325, 397], wide: [145, 360], width: 180, first: 'hook', last: 'hook' },
    browser:               { text: '浏览器', layer: 0, tone: 'client', narrow: [325, 61], wide: [145, 235], width: 180, first: 'S0' },
    frontend:              { text: '前端程序', layer: 0, tone: 'client', narrow: [325, 129], wide: [145, 328], width: 180, first: 'S1' },
    network:               { text: '局域网', layer: 1, tone: 'net', narrow: [325, 228], wide: [465, 328], width: 180, first: 'S4' },
    dns:                   { text: 'DNS 解析', layer: 1, tone: 'net', narrow: [126, 228], wide: [465, 188], width: 155, first: 'S5a' },
    'local-file':          { text: '本机 HTML 文件', layer: 4, tone: 'data', narrow: [130, 612], wide: [1604, 510], width: 180, first: 'S0', last: 'S4' },
    ingress:               { text: 'HTTPS 入口／反代', layer: 2, tone: 'access', narrow: [325, 310], wide: [793, 328], width: 220, first: 'S5' },
    'load-balancer':       { text: '负载均衡', layer: 2, tone: 'access', narrow: [325, 377], wide: [793, 412], width: 180, first: 'S6' },
    'api-adapter':         { text: 'API 网关／BFF', layer: 2, tone: 'access', narrow: [325, 444], wide: [793, 496], width: 200, first: 'S8' },
    'static-origin':       { text: '静态文件服务', layer: 3, tone: 'app', narrow: [130, 527], wide: [1208, 188], width: 180, first: 'S1' },
    backend:               { text: '投票后端', layer: 3, tone: 'app', narrow: [325, 527], wide: [1208, 496], width: 180, first: 'S2', last: 'S5' },
    'backend-replicas':    { text: '多个后端实例', layer: 3, tone: 'app', narrow: [325, 527], wide: [1208, 496], width: 180, first: 'S6', last: 'S6' },
    'business-services':   { text: '业务服务群', layer: 3, tone: 'app', narrow: [325, 527], wide: [1208, 496], width: 180, first: 'S7' },
    database:              { text: '数据库', layer: 4, tone: 'data', narrow: [325, 612], wide: [1604, 496], width: 180, first: 'S3' },
    cdn:                   { text: 'CDN 边缘节点', layer: 2, tone: 'access', narrow: [558, 310], wide: [793, 99], width: 176, first: 'S9' },
    'media-origin':        { text: '媒体源站／存储', layer: 4, tone: 'data', narrow: [558, 612], wide: [1604, 99], width: 196, first: 'S9' },
} satisfies Record<string, NodeSpec>;
type NodeId = keyof typeof nodes;
type Port = 'top' | 'right' | 'bottom' | 'left';
type Route = readonly [Port, readonly Point[], Port];
interface Edge { from: NodeId; to: NodeId; first: Stage; last?: Stage; narrow?: Route; wide?: Route; dashed?: boolean; }
const edges: Edge[] = [
    { from: 'browser', to: 'local-file', first: 'S0', last: 'S0', narrow: ['left', [[26, 61], [26, 612]], 'left'] },
    { from: 'browser', to: 'frontend', first: 'S1' },
    { from: 'frontend', to: 'static-origin', first: 'S1', last: 'S3', narrow: ['left', [[130, 129]], 'top'] },
    { from: 'frontend', to: 'backend', first: 'S2', last: 'S3' },
    { from: 'static-origin', to: 'local-file', first: 'S1', last: 'S4' },
    { from: 'frontend', to: 'network', first: 'S4', wide: ['right', [], 'left'] },
    { from: 'frontend', to: 'dns', first: 'S5a', narrow: ['left', [[126, 129]], 'top'], wide: ['right', [[300, 328], [300, 188]], 'left'], dashed: true },
    { from: 'network', to: 'backend', first: 'S4', last: 'S5a' },
    { from: 'network', to: 'static-origin', first: 'S4', last: 'S5a', narrow: ['bottom', [[325, 265], [130, 265]], 'top'] },
    { from: 'network', to: 'ingress', first: 'S5', wide: ['right', [], 'left'] },
    { from: 'ingress', to: 'static-origin', first: 'S5', narrow: ['left', [[130, 310]], 'top'], wide: ['right', [[1025, 328], [1025, 188]], 'left'] },
    { from: 'ingress', to: 'backend', first: 'S5', last: 'S5' },
    { from: 'backend', to: 'database', first: 'S3', last: 'S5' },
    { from: 'ingress', to: 'load-balancer', first: 'S6' },
    { from: 'load-balancer', to: 'backend-replicas', first: 'S6', last: 'S6' },
    { from: 'backend-replicas', to: 'database', first: 'S6', last: 'S6' },
    { from: 'load-balancer', to: 'business-services', first: 'S7', last: 'S7' },
    { from: 'load-balancer', to: 'api-adapter', first: 'S8' },
    { from: 'api-adapter', to: 'business-services', first: 'S8', wide: ['right', [], 'left'] },
    { from: 'business-services', to: 'database', first: 'S7', wide: ['right', [], 'left'] },
    { from: 'frontend', to: 'cdn', first: 'S9', narrow: ['right', [[558, 129]], 'top'], wide: ['right', [[264, 328], [264, 99]], 'left'] },
    { from: 'cdn', to: 'media-origin', first: 'S9', wide: ['right', [], 'left'], dashed: true },
];

const defaultRoute: Route = ['bottom', [], 'top'];
const nodeHeight = 48;
function port(node: NodeSpec, kind: Port, wide: boolean): Point {
    const [x, y] = wide ? node.wide : node.narrow;
    const halfW = (node.width + (wide ? 55 : 0)) / 2;
    const ports: Record<Port, Point> = { top: [x, y - nodeHeight / 2], right: [x + halfW, y], bottom: [x, y + nodeHeight / 2], left: [x - halfW, y] };
    return ports[kind];
}

export function architecture({ stage, focus = [], status = {}, label, omit = [] }: Architecture, wide = false): string {
    const nodeIds = (Object.keys(nodes) as NodeId[]).filter((id) => {
        const n: NodeSpec = nodes[id];
        return !omit.includes(id) && inStage(stage, n.first, n.last);
    });
    const visible = new Set(nodeIds);
    const activeLayers = new Set(nodeIds.map((id) => nodes[id].layer));
    const title = label ?? (stage === 'hook' ? stageNames.hook : `${stage} · ${stageNames[stage]}`);
    const layerMarks = layers.map((name, i) => {
        if (!activeLayers.has(i as Layer) || stage === 'hook') return '';
        if (wide) {
            const x = [145, 465, 793, 1208, 1604][i];
            return `<text class="arch-layer" x="${x}" y="35" text-anchor="middle">0${i + 1} / ${name}</text>`;
        }
        const y = [17, 179, 273, 491, 577][i];
        return `<text class="arch-layer" x="8" y="${y}">0${i + 1} / ${name}</text>`;
    }).join('');
    const paths = edges.filter((e) => visible.has(e.from) && visible.has(e.to) && inStage(stage, e.first, e.last))
        .sort((a, b) => Number(focus.includes(`${a.from}-${a.to}`)) - Number(focus.includes(`${b.from}-${b.to}`)))
        .map((e) => {
            const id = `${e.from}-${e.to}`;
            const [fromPort, via, toPort] = (wide ? e.wide : e.narrow) ?? defaultRoute;
            const points = [port(nodes[e.from], fromPort, wide), ...via, port(nodes[e.to], toPort, wide)];
            // 独立、显式的空心箭头，不用全局 marker id，以免幻灯片之间重名。
            const d = points.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ');
            const [x, y] = points[points.length - 1];
            const [px, py] = points[points.length - 2];
            const a = Math.atan2(y - py, x - px);
            const arm = (offset: number) => `${x - 9 * Math.cos(a + offset)} ${y - 9 * Math.sin(a + offset)}`;
            const blocked = status[id] === 'offline' || status[e.from] === 'offline' || status[e.to] === 'offline';
            const bx = x - 22 * Math.cos(a);
            const by = y - 22 * Math.sin(a);
            return `<g data-edge="${id}" class="arch-edge${focus.includes(id) ? ' is-focus' : ''}${e.dashed ? ' is-dashed' : ''}${blocked ? ' is-blocked' : ''}"><path class="arch-line" d="${d}"/>${blocked ? `<path d="M${bx - 6} ${by - 6}l12 12m0 -12-12 12"/>` : `<path d="M${arm(.56)} L${x} ${y} L${arm(-.56)}"/>`}</g>`;
        }).join('');
    const glyphs = nodeIds.map((id) => {
        const n = nodes[id];
        const [x, y] = wide ? n.wide : n.narrow;
        const w = n.width + (wide ? 55 : 0);
        const state = status[id];
        const left = -w / 2;
        const strong = focus.includes(id);
        const text = id === 'network' && publicNet(stage) ? '公网网络' : n.text;
        return `<g class="arch-node tone-${n.tone}${strong ? ' is-focus' : ''}${state ? ' has-fault' : ''}" data-node="${id}" transform="translate(${x},${y})">
          <rect x="${left}" y="-24" width="${w}" height="48" rx="3"/>
          ${strong ? `<path class="arch-focus-mark" d="M${left - 9} -13v26"/>` : ''}
          <text y="${state ? -5 : 7}" text-anchor="middle">${text}</text>
          ${state ? `<text class="arch-fault-label" y="16" text-anchor="middle">${state === 'offline' ? '× 不可用' : '! 异常'}</text>` : ''}
        </g>`;
    }).join('');
    const hook = stage === 'hook' ? '<path class="arch-question-line" d="M325 86V208 M325 262V372"/><text class="arch-question" x="325" y="247" text-anchor="middle">？</text>' : '';
    const description = wide ? '实线为教学请求路径，虚线为 DNS 解析或缓存回源。' : '工程职责不等于独立机器';
    return `<figure class="architecture${wide ? ' architecture--wide' : ''}" data-stage="${stage}">
      <figcaption><span>系统地图</span><strong>${title}</strong></figcaption>
      <svg viewBox="${wide ? '0 0 1750 555' : '0 0 665 650'}" preserveAspectRatio="xMidYMin meet" role="img" aria-label="${title}：${nodeIds.map((id) => nodes[id].text).join('、')}">${layerMarks}${hook}${paths}${glyphs}</svg>
      ${stage === 'hook' ? '' : `<div class="arch-key"><span>— 请求</span><span>┄ 查询／回源</span>${Object.keys(status).length ? '<span class="fault-text">× 故障</span>' : ''}<span class="arch-scope">教学模型 · ${description}</span></div>`}
    </figure>`;
}