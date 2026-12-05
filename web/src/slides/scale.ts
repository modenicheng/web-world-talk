import '../../styles/scale.css';
import figureAsset from '../assets/evidence/microsoft-figure-1.png';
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
    stage: 'S8', focus: cascadeFocus, status: { 'load-balancer': 'degraded' }, label: '故障在接入层扩散',
} as const;

const cascade: DistributionFrame[] = [
    { online: 5, title: '五台网关都能接单', explanation: '请求分给五台网关，彼此相同的潜伏缺陷还未触发。' },
    { online: 4, title: '一台失效，流量转给其余四台', explanation: '请求只沿四条可用路径下发，每台分到的请求变多。' },
    { online: 2, stressed: true, title: '相同缺陷被触发，只剩两台', explanation: '高负载下又有两台失效，全部请求改走剩下两条路径。' },
    { online: 1, stressed: true, title: '最后一台接到全部流量', explanation: '所有请求都发往同一台，已超出它的额定容量。' },
    { online: 0, title: '五台都失效，切流失去作用', explanation: '已无可用路径，请求停在调度端，无法下发。' },
];

function processBoundary(label: string, contents: string): string {
    return `<div class="process-boundary">
      <p class="visual-label">${label}</p>${contents}</div>`;
}

function destinations(): string {
    return `<div class="service-destinations">
      ${tile('账号', '', 'app', 'device-desktop')}${tile('稿件', '', 'app', 'file-code')}${tile('评论', '', 'app', 'api')}
    </div>`;
}

function apiRoute(mediated: boolean): string {
    const connector = (paths: string) => `<svg aria-hidden="true" viewBox="0 0 440 50" width="100%" height="50" class="service-connector">
      <path d="${paths}" fill="none" stroke="var(--access)" stroke-width="2.5"/>
    </svg>`;
    const line = connector('M220 0 V44 m-6 -6 l6 6 l6 -6');
    const branch = connector('M220 0 V22 H74 V44 m-6 -6 l6 6 l6 -6 M220 22 V44 m-6 -6 l6 6 l6 -6 M220 22 H366 V44 m-6 -6 l6 6 l6 -6');
    return `${tile('视频页', '', 'client', 'video')}
      ${mediated ? `${line}${tile('API 网关', '统一接入、转发，可做鉴权和限流', 'access', 'router')}
        ${line}${tile('BFF', '为当前页面聚合、裁剪数据', 'app', 'api')}` : ''}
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

export const scale = [
    // P22
    teaching({
        title: '一台忙不过来：升级一台，还是多跑几台？', chapter: 4,
        arch: [{ stage: 'S5', focus: ['backend'], label: '一台后端到达容量上限' }, { stage: 'S6', focus: ['load-balancer', 'backend-replicas', 'database', 'load-balancer-backend-replicas', 'backend-replicas-database'], label: '对外仍是同一个入口' }],
        body: `<div class="stack">
          <p class="visual-label">投票请求越来越多</p>
          ${stepOnly(0, flow(tile('请求持续增加', '', 'client'), tile('单台后端到达容量上限', '后续请求等待', 'app')))}
          ${revealAt(1, compare(
              `<div class="mini-heading">纵向扩展</div>
                ${tile('一台换成更强的一台', '增加 CPU、内存等单机资源', 'app')}
                <p class="caption">改动少；仍有单机上限，也仍怕这一台坏掉。</p>`,
              `<div class="mini-heading">横向扩展</div>
                ${tile('同一后端运行多份', '由负载均衡分配请求', 'app')}
                <p class="caption">能分摊请求；票数仍须写入同一份可信记录。</p>`,
          ))}
          ${revealAt(1, note('后端多跑几台，不等于数据库也扩了容。'))}
        </div>`,
        notes: `<p><strong>35:00–36:45｜</strong>先回扣关后端：静态文件独立可达、前端又能处理错误，页面才可以显示提示；显示不等于能投票。转问：访问量大到一台忙不过来怎么办？</p><p>纵向是给一台加资源，横向是多跑同一应用。负载均衡负责分配，票数不能由各台在内存各记各的。比较完转到下一页，看坏一台时请求怎么走。</p>`,
    }),
    // P23
    teaching({
        title: '坏一台，剩下的机器能接住吗？', chapter: 4, layout: 'demo',
        arch: { stage: 'S6', focus: ['load-balancer', 'backend-replicas', 'load-balancer-backend-replicas'], label: '负载均衡把请求分给多个后端' },
        body: `<div class="stack" data-step-still>
          <p class="visual-label">案例：投票后端故障转移</p>
          ${failover.map((frame, i) => stepOnly(i, distribution('投票实例', backendCount, frame))).join('')}
          <p class="caption">圆点是下发的请求，红色菱形是未获响应的请求。负荷条中线是单台额定容量。</p>
        </div>`,
        notes: `<p><strong>36:45–38:00｜</strong>依次点：三台正常 → 一台停止响应但尚未摘除 → 健康检查摘除、剩余健康实例接管新请求。每步演示同一批请求，负荷条假设总需求恒定、每个请求代价相同。</p><p>问“用户一定完全无感吗？”不一定：已经发到坏节点的请求可能失败；并且要有容量才能接手。等量请求不代表等量工作，尤其是读统计和写票成本不同的时候。</p>`,
    }),
    // P24
    teaching({
        title: '单体与微服务，差别在进程边界', chapter: 4,
        arch: { stage: 'S7', focus: ['business-services', 'load-balancer-business-services'], label: '把不同职责放进可独立部署的服务' },
        body: `<div class="stack">
          ${compare(
              `<div class="mini-heading">单体</div>
              ${processBoundary('一个后端进程 · 一起发布', `<div class="process-units">${tile('投票', '', 'app')}${tile('留言', '', 'app')}${tile('发通知', '', 'app')}</div>`)}
              <p class="caption">模块可以分开写，但进程崩溃可能一起停。</p>`,
              `<div class="mini-heading">微服务</div>
              <div class="process-units">
                ${processBoundary('投票进程', '校验、计票')}
                ${processBoundary('留言进程', '接收留言')}
                ${processBoundary('通知进程', '处理消息')}
              </div>
              <p class="caption">可以各自发布；同步依赖仍可传递故障。</p>`,
          )}
          <p class="caption">B 站稿件生产：大单体 → 分层架构 → 微服务。</p>
        </div>`,
        source: sourceLink(qcon, 'QCon 上海 2024 · B 站稿件生产架构演进'),
        notes: `<p><strong>38:00–40:30｜</strong>指框：单体是多个模块共用一个进程/部署单元，不代表代码全在一个文件里；右边是可独立运行和部署的服务。也可以横向复制单体，这与按功能拆服务是两件事。</p><p>留十秒判断：必须等到通知发完，才告诉用户投票成功吗？共享进程退出会影响其余模块；拆开后若投票同步等待通知，故障仍可传回。合理隔离才有收益，代价是网络通信、联调、运维。</p><p>QCon 例子是稿件生产系统的公开演进，不是 B 站全站拓扑；左图的投票业务只是教学模型。</p>`,
    }),
    // P25
    teaching({
        title: '服务拆开了，谁来给页面拼数据？', chapter: 4, layout: 'interactive',
        arch: [
            { stage: 'S7', focus: ['browser', 'business-services'], label: '业务已拆分，还没有增加适配层' },
            { stage: 'S8', focus: ['ingress', 'api-adapter', 'business-services'], label: '统一接入，按页面需要编排数据' },
        ],
        body: `<div class="stack">
          <p class="visual-label">同一个视频页需要账号、稿件、评论</p>
          ${compare(
              `<div class="mini-heading">客户端直接请求</div>${apiRoute(false)}
                <p class="caption">手机分别调用，再自己拼结果。</p>`,
              `<div class="mini-heading">统一接入与适配</div>
                <div class="api-reveal">
                  ${stepOnly(0, `<p class="caption">能不能让同一个请求拿到页面需要的数据？</p>`)}
                  ${revealAt(1, `${apiRoute(true)}<p class="caption">客户端只对接面向页面的接口。</p>`, { reserve: true })}
                </div>`,
          )}
        </div>`,
        source: sourceLink(bilibiliApi, 'B 站工程分享 · API 网关从 0 到 1 的演进'),
        notes: `<p><strong>40:30–42:00｜</strong>先停在直连状态：三个服务、三个请求，谁做聚合？推进到统一入口。API 网关负责通用的接入、路由和策略；BFF（Backend for Frontend，面向前端的后端）按这个终端或页面的需要组数据。职责不等同，工程上不一定是两个独立部署。</p><p>示意对照不是内部拓扑。收束：终端不必了解所有内部依赖，但更多流量会依赖统一入口。</p>`,
    }),
    // P26
    teaching({
        title: 'B 站 2021：业务拆开，共享入口仍会故障', chapter: 4, layout: 'case',
        arch: { stage: 'S8', focus: ['ingress', 'load-balancer', 'ingress-load-balancer', 'business-services'], status: { 'load-balancer': 'offline' }, label: '故障发生在共享接入层，不是各业务同时出错' },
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
    // P27
    teaching({
        title: 'Microsoft 365：三个条件撞上一个潜伏缺陷', chapter: 4, layout: 'case',
        arch: { stage: 'S8', focus: ['ingress', 'load-balancer', 'business-services'], status: { ingress: 'degraded' }, label: '压力集中到共享接入层' },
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
    // P28
    teaching({
        title: '自动切流，为什么把故障越推越远？', chapter: 4, layout: 'demo',
        arch: [
            { stage: 'S8', focus: cascadeFocus, label: '接入层正常' },
            cascadeDegraded, cascadeDegraded, cascadeDegraded,
            { stage: 'S8', focus: cascadeFocus, status: { 'load-balancer': 'offline' }, label: '接入层无节点可接手' },
        ],
        body: `<div class="stack" data-step-still>
          <p class="visual-label">案例：五台网关分摊流量</p>
          ${cascade.map((frame, i) => stepOnly(i, distribution('网关', gatewayCount, frame))).join('')}
          <p class="caption">假设流量不变、均分给存活节点；负荷条中线是单台额定容量，百分比不是 CPU 使用率。</p>
        </div>`,
        source: sourceLink(`${msReport}#page=6`, '微软最终事故报告 · 扩散机制见第 6–8 页（公开镜像）'),
        notes: `<p><strong>五帧只演因果：</strong>5 台正常 → 1 台失效 → 剩余节点接手后陆续触发相同缺陷 → 更少节点承担更多请求 → 无节点可接手。这里假设总需求等于两台额定容量，40%、50%、100%、200% 分别是理论分摊需求，不是实测，也不表示超过某个固定阈值必然失效。</p><p>联系微软报告：先区内、再跨区转移；其他区域同样存在缺陷。部分节点重启后接到积压流量，又失去响应。对照上一例投票后端故障转移：那次有健康且有余量的接手方，这次没有这样的保证。</p>`,
    }),
    // P29
    teaching({
        title: '冗余为什么不等于可靠性？', chapter: 4, layout: 'case',
        arch: { stage: 'S8', focus: ['ingress', 'load-balancer', 'api-adapter', 'business-services'], label: '看共享依赖，也看接手容量和恢复路径' },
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
        notes: `<p><strong>到 46:00 切媒体。</strong>有原图才指原图，否则只提示链接。图记录 11 月 12 日北美网关机器健康，横轴可见刻度 16:15–17:45 UTC。绿为健康、红为异常、灰为不在服务、浅蓝为没有健康指标数据（报告图注解释为无响应）。报告第 8 页称后续低谷北美网关服务器超过 80% 无响应；不可从图读出这个数，也不是全球服务、用户或邮件的比例。</p><p>主要影响 Exchange Online 并波及相关功能。11 月 12 日 16:20 到 11 月 13 日 16:10 UTC 是客户影响窗口；随后仍在监控和处理积压邮件，11 月 14 日 04:15 UTC 才正式宣告解决。已存客户数据未受影响；排队的企业邮件最终全部送达，部分发往长期不活跃个人邮箱的邮件超期退回。</p><p>结论：用贴近生产的负荷压测切流，给接手侧留余量、控流量，并演练恢复。超时时只讲结论，再切媒体。${sourceLink(`${msReport}#page=2`, '影响范围与邮件：第 2–3 页')} · ${sourceLink(`${msReport}#page=5`, '影响窗口：第 5 页')} · ${sourceLink(`${msReport}#page=8`, '北美低谷：第 8 页')}</p>`,
    }),
];
