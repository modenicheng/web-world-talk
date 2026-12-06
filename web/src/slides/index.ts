/* === 页序与结尾 === */
import '../../styles/recap.css';
import { opening } from './interactive.js';
import { application } from './application.js';
import { dataSlides } from './data.js';
import { networkSlides } from './network.js';
import { scale } from './scale.js';
import { mediaSlides } from './media.js';
import { teaching, stepOnly } from './_templates.js';
import type { Architecture } from './architecture.js';

const replay: { line: string; arch: Architecture }[] = [
    { line: '01 · 先找到入口：DNS 查地址，HTTPS 请求走另一条路。', arch: { stage: 'S9', focus: ['browser', 'frontend', 'network', 'dns', 'ingress', 'frontend-dns', 'frontend-network', 'network-ingress'], label: '全景 · 完整 Web 教学模型' } },
    { line: '02 · 就近分发内容：前端、大文件与视频先走 CDN 边缘节点，未命中再回源。', arch: { stage: 'S9', focus: ['frontend', 'cdn', 'media-origin', 'frontend-cdn', 'cdn-media-origin'], label: '全景 · 边缘分发与回源' } },
    { line: '03 · 静态页直出：没有上 CDN 的前端资源，也可由入口交给静态文件服务。', arch: { stage: 'S9', focus: ['ingress', 'static-origin', 'ingress-static-origin'], label: '全景 · 静态文件服务' } },
    { line: '04 · 提交投票：动态请求经接入与负载均衡交给业务程序，数据库保留记录。', arch: { stage: 'S9', focus: ['load-balancer', 'api-adapter', 'business-services', 'database', 'ingress-load-balancer', 'load-balancer-api-adapter', 'api-adapter-business-services', 'business-services-database'], label: '全景 · 动态业务与数据' } },
];
const panorama = teaching({ chapter: 6, layout: 'wide', title: '从一次投票，看见整个 Web 世界', arch: replay.map((frame) => frame.arch),
    body: `<div class="stack">${replay.map((frame, i) => stepOnly(i, `<p>${frame.line}</p>`)).join('')}</div>`,
    notes: '<p><strong>53:00–55:00｜</strong>回到开场点下的那一票，用全景回放四段路径。统计仍要从后端取得，不能把客户端视图当记录。图由投票一路扩展到假想大型服务，不是现场投票系统或任何公司的生产拓扑。</p>' });
const diagnostics = teaching({ chapter: 6, title: '下次遇到网络问题，你可以先问什么？', arch: { stage: 'S9', focus: ['browser', 'frontend', 'network', 'ingress', 'business-services', 'database'] },
    body: `<div class="summary-grid">${[
        ['client', '01 / 用户设备', '界面能正常打开吗？', '换浏览器或设备，比较是否只在一处异常。'],
        ['net', '02 / 网络', '能找到并连上入口吗？', '区分域名解析、连接失败与局域网范围。'],
        ['app', '03 / 业务', '发送操作后，程序如何回应？', '看响应状态与提示，不能只看按钮是否亮。'],
        ['data', '04 / 数据', '操作真正记录了吗？', '区分旧显示、未提交、未保存与恢复失败。'],
    ].map(([tone, label, title, detail]) => `<div class="tone-${tone}"><div class="visual-label">${label}</div><p class="mini-heading">${title}</p><p class="caption">${detail}</p></div>`).join('')}</div>`,
    notes: '<p>不是要求观众背术语，而是先判定故障在哪一层。做应用也可以反问：只是代码已写好，还是其他人能打开？失败如何提示，重启后数据还能恢复吗？55:00 转入问答。</p>' });
const links = [
    ['B 站稿件生产架构演进', '匡锡斌 · QCon 上海 2024 大会议题', 'https://qcon.infoq.cn/2024/shanghai/presentation/6138'],
    ['B 站基于微服务的 API 网关演进', '周佳辉 · B 站工程师分享转载', 'https://cloud.tencent.com/developer/article/2022190'],
    ['2021.07.13 我们是这样崩的', '哔哩哔哩技术官方复盘 · 授权转载', 'https://cloud.tencent.cn/developer/article/2251012'],
    ['Post Incident Report for Microsoft 365', 'Microsoft · EX1550543 / MO1550821 · 2026-11-20 · 公开镜像，第 7 页 Figure 1', 'https://www.365fanatic.com/wp-content/uploads/2026/11/postincidentreport-mo1550821.pdf?utm_source=chatgpt.com#page=7'],
];
const questionSlide = teaching({ chapter: 6, layout: 'interactive', title: '谢谢大家',
    body: `<div class="question-and-sources">
      <div class="closing-thanks">
        <p class="closing-lead">欢迎现场举手提问与交流</p>
        <p class="caption">从一次点击出发，祝你把看到的每一页都拆明白。</p>
      </div>
      <section aria-labelledby="sources-title"><h2 class="visual-label" id="sources-title">参考资料</h2>
        <ol class="sources">${links.map(([title, caption, link], i) => `<li><span class="ref">[${i + 1}]</span><div><a href="${link}" target="_blank" rel="noopener noreferrer">${title}</a><p class="caption">${caption}</p></div></li>`).join('')}</ol>
      </section></div>`,
    notes: '<p><strong>55:00–60:00｜</strong>致谢并邀请现场举手提问与交流。参考资料保留在页面底部。</p>' });

export default [...opening, ...application, ...dataSlides, ...networkSlides, ...scale, ...mediaSlides, panorama, diagnostics, questionSlide];
