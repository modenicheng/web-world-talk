/* === 页序与结尾 === */
import '../../styles/recap.css';
import { opening } from './interactive.js';
import { application } from './application.js';
import { dataSlides } from './data.js';
import { networkSlides } from './network.js';
import { scale } from './scale.js';
import { teaching, stepOnly } from './_templates.js';
import type { Architecture } from './architecture.js';

const replay: { line: string; arch: Architecture }[] = [
    { line: '01 · 找到入口：DNS 查出地址，浏览器经 HTTPS 与公网入口建立连接。', arch: { stage: 'S9', focus: ['browser', 'frontend', 'network', 'dns', 'ingress', 'frontend-dns', 'frontend-network', 'network-ingress'], label: '全景 · 寻址与安全连接' } },
    { line: '02 · 分发静态资源：前端文件与大体积内容先走 CDN 边缘节点，未命中再回源；未接入 CDN 时也可由静态文件服务直接返回。', arch: { stage: 'S9', focus: ['frontend', 'cdn', 'media-origin', 'frontend-cdn', 'cdn-media-origin', 'ingress', 'static-origin', 'ingress-static-origin'], label: '全景 · 静态资源分发' } },
    { line: '03 · 处理动态投票：业务请求经共享接入层（入口、负载均衡、API 网关）进入业务服务，结果持久写入数据库。', arch: { stage: 'S9', focus: ['load-balancer', 'api-adapter', 'business-services', 'database', 'ingress-load-balancer', 'load-balancer-api-adapter', 'api-adapter-business-services', 'business-services-database'], label: '全景 · 动态业务与数据持久' } },
];
// P28
const panorama = teaching({ chapter: 5, layout: 'wide', title: '回到开场的那一票', arch: replay.map((frame) => frame.arch),
    body: `<div class="stack">${replay.map((frame, i) => stepOnly(i, `<p>${frame.line}</p>`)).join('')}</div>`,
    notes: '<p><strong>52:00–53:30｜</strong>回到开场手机点下的那一票，分三步回放完整路径：寻址连接 → 静态资源分发 → 动态业务与数据持久。说明这张全景是从小投票一路推演到大型服务的教学模型，并非现场投票工具或某家公司的真实拓扑。</p>' });
// P29
const diagnostics = teaching({ chapter: 5, title: '遇到网页异常时，可以按哪几层排查？', arch: { stage: 'S9', focus: ['browser', 'frontend', 'network', 'ingress', 'business-services', 'database'] },
    body: `<div class="summary-grid">${[
        ['client', '01 / 设备与界面', '页面本身能正常打开吗？', '换浏览器或设备对照，区分是否只是本地缓存或显示异常。'],
        ['net', '02 / 网络与入口', '能找到并连上服务入口吗？', '区分域名解析、内网/公网范围、端口监听与连接受阻。'],
        ['app', '03 / 业务程序', '请求发出后，服务如何回应？', '观察 Network 响应状态与错误提示，区分业务报错与共享入口故障。'],
        ['data', '04 / 数据记录', '操作真正落盘保存了吗？', '区分本地旧显示、提交失败、并发冲突与重启恢复失败。'],
    ].map(([tone, label, title, detail]) => `<div class="tone-${tone}"><div class="visual-label">${label}</div><p class="mini-heading">${title}</p><p class="caption">${detail}</p></div>`).join('')}</div>`,
    notes: '<p><strong>53:30–55:00｜</strong>按“设备与界面 → 网络与入口 → 业务程序 → 数据记录”四层收束。做个人项目或借助 AI 搭建网页时，也可以用同一套清单核对：代码保存了、程序在运行、外部能连上、重启后数据能恢复。55:00 转入问答。</p>' });

const links = [
    ['B 站稿件生产架构演进', '匡锡斌 · QCon 上海 2024 大会议题', 'https://qcon.infoq.cn/2024/shanghai/presentation/6138'],
    ['B 站基于微服务的 API 网关演进', '周佳辉 · B 站工程师分享转载', 'https://cloud.tencent.com/developer/article/2022190'],
    ['2021.07.13 我们是这样崩的', '哔哩哔哩技术官方复盘 · 授权转载', 'https://cloud.tencent.cn/developer/article/2251012'],
    ['Post Incident Report for Microsoft 365', 'Microsoft · EX1550543 / MO1550821 · 2026-11-20 · 公开镜像（Figure 1 见第 7 页）', 'https://www.365fanatic.com/wp-content/uploads/2026/11/postincidentreport-mo1550821.pdf#page=7'],
];
// P30
const questionSlide = teaching({ chapter: 5, layout: 'interactive', title: '谢谢大家',
    body: `<div class="question-and-sources">
      <div class="closing-thanks">
        <p class="closing-lead">欢迎现场举手提问与交流</p>
        <p class="caption">日常上网遇到的现象，或者自己写网页、用 AI 做应用时碰到的问题，都可以聊。</p>
      </div>
      <section aria-labelledby="sources-title"><h2 class="visual-label" id="sources-title">参考资料</h2>
        <ol class="sources">${links.map(([title, caption, link], i) => `<li><span class="ref">[${i + 1}]</span><div><a href="${link}" target="_blank" rel="noopener noreferrer">${title}</a><p class="caption">${caption}</p></div></li>`).join('')}</ol>
      </section></div>`,
    notes: '<p><strong>55:00–60:00｜</strong>致谢并邀请现场举手提问与交流。服务发现、B 站 Lua 细节、Microsoft 365 Figure 1（报告第 7 页）与网络部署补充材料备于讲稿附录，有追问时展开。</p>' });

export default [...opening, ...application, ...dataSlides, ...networkSlides, ...scale, panorama, diagnostics, questionSlide];
