/* === 第五幕：沿同一条媒体路径解释资源、时间和缺失 === */
import '../../styles/media.css';
import type { Architecture } from './architecture.js';
import { teaching, stepOnly, stepButtons, flow, tile, note } from './_templates.js';

const media: Architecture = { stage: 'S9', focus: ['frontend', 'cdn', 'frontend-cdn'] };
const svg = (height: number, alt: string, content: string) => `<svg class="media-diagram" viewBox="0 0 1000 ${height}" role="img" aria-label="${alt}">${content}</svg>`;
const labels = (items: [number, number, string][]) => items.map(([x, y, text]) => `<text x="${x}" y="${y}">${text}</text>`).join('');

function cdnVisual(distributed: boolean): string {
    const cities = ['北京', '上海', '广州'];
    const users = cities.map((city, i) => `<g transform="translate(0 ${i * 115})"><rect x="35" y="20" width="154" height="54" rx="3" fill="var(--client-bg)" stroke="var(--client)"/><text x="112" y="55" text-anchor="middle">${city}用户</text>
      ${distributed ? '<path d="M189 47H446m-8-6 8 6-8 6" class="svg-main"/><rect x="446" y="20" width="186" height="54" rx="3" fill="var(--access-bg)" stroke="var(--access)"/><text x="539" y="55" text-anchor="middle">附近边缘缓存</text>' : `<path d="M189 47H${640 - i * 32} V${162 - i * 115}H810" class="svg-main"/>`}</g>`).join('');
    return svg(353, distributed ? '三地用户就近从边缘节点读取；未命中时边缘节点查询源站' : '三地用户都从远端源站读取视频', `${users}
      ${distributed ? '<path d="M632 47H738V162H810 M632 162H810 M632 277H738V162" class="svg-dash"/><text class="svg-small" x="692" y="94">未命中</text>' : '<text class="svg-small" x="290" y="144">每次都远程取同一份内容</text>'}
      <path d="M802 156l8 6-8 6" class="${distributed ? 'svg-dash' : 'svg-main'}"/>
      <rect x="810" y="135" width="151" height="54" rx="3" fill="var(--data-bg)" stroke="var(--data)"/><text x="885" y="170" text-anchor="middle">媒体源站</text>`);
}

function filmframe(index: number): string {
    const train = 9 + index * 9;
    return `<svg viewBox="0 0 120 62" aria-hidden="true"><rect width="120" height="62" fill="#deebed"/><circle cx="${102 - index * 4}" cy="15" r="7" fill="#e1bc77"/><path d="M0 42 24 22 55 44 85 24 120 43V62H0" fill="#9fb5a4"/><path d="M0 52H120" stroke="#66818a"/><rect x="${train}" y="43" width="34" height="11" rx="2" fill="#315871"/><path d="M${train + 5} 47h18" stroke="#f4f2e8" stroke-width="3"/></svg>`;
}
function filmstrip(current: number): string {
    const tail = current > 4 ? current + 1 : current + 2;
    return `<div class="filmstrip">${Array.from({ length: 8 }, (_, i) => `<div class="film-segment ${i < current ? 'seen' : i === current ? 'current' : i <= tail ? 'buffer' : ''}" ${i === current ? 'aria-current="true"' : ''}>${filmframe(i)}<span>${i * 4}s</span></div>`).join('')}</div>`;
}

const bandwidth = (adaptive: boolean) => svg(400, adaptive ? '带宽跌落时播放器降低所选码率，带宽回升时再调高' : '可用带宽跌到高码率之下', `
  ${[92, 179, 258].map((y, i) => `<path class="svg-rule" d="M125 ${y}H962"/><text x="15" y="${y + 7}">${['高码率','中码率','低码率'][i]}</text>`).join('')}
  <path class="svg-rule" d="M125 45V325H962"/>
  <path d="M125 57L285 52 389 100 470 214 606 220 706 127 838 62 962 58" fill="none" stroke="var(--muted)" stroke-width="4" stroke-dasharray="10 7"/>
  <path class="svg-main" d="${adaptive ? 'M125 92H370V179H453V258H655V179H785V92H962' : 'M125 92H962'}"/>
  ${labels([[126,375,'── 所选码率'],[337,375,'┄ 可用带宽'],[886,363,'时间 →']])}`);

const timeRows = svg(420, '三条时间轴共用现在这一刻。点播未来段已经完成；普通直播播放点落后较多；实时连麦播放点更贴近现在。', `
  <path d="M763 48V394" class="svg-dash"/><text x="763" y="36" text-anchor="middle" class="svg-strong">现在</text>
  ${[['点播', 120, 510, 948, '后半段已经存在'], ['普通直播', 230, 518, 763, '留缓冲'], ['实时连麦', 340, 708, 763, '要及时接话']].map(([name, y, played, end, tip]) => {
        const n = Number(y); return `<text x="12" y="${n + 8}" class="svg-strong">${name}</text><path d="M185 ${n}H948" class="svg-dash"/><path d="M185 ${n}H${end}" class="svg-main"/><circle cx="${played}" cy="${n}" r="9" fill="var(--paper)" stroke="var(--client)" stroke-width="4"/><text class="svg-small" x="${name === '实时连麦' ? 677 : Number(played) + 12}" y="${n + 40}">${tip}</text>`;
  }).join('')}`);

function packetRows(phase: number): string {
    const row = (caption: string, realtime: boolean) => `<div><p class="visual-label">${caption}</p>${flow(tile('01', '已到达', 'net'), tile('02', realtime && phase ? '过期，跳过' : phase ? '重传补齐' : '× 缺失', realtime && phase || !phase ? 'fault' : 'app'), tile('03', realtime && phase ? '按时播放' : phase ? '按序交付' : '已到达', phase ? 'app' : 'net'))}</div>`;
    return row('文件下载 · 完整交付', false) + row('实时连麦 · 播放时限优先', true);
}

export const mediaSlides = [
    teaching({ chapter: 5, title: '为什么视频不能全部从一台服务器下载？', arch: [{ stage: 'S8', focus: ['frontend', 'business-services'] }, { ...media, focus: [...media.focus!, 'media-origin', 'cdn-media-origin'] }],
        body: `<div class="stack"><p class="visual-label">泛化内容分发示意 · 地名不代表 B 站节点</p>${stepOnly(0, cdnVisual(false))}${stepOnly(1, cdnVisual(true))}${stepButtons('改为就近分发')}${note('边缘缓存命中就直接发给用户；未命中才回源。')}</div>`,
        notes: '<p><strong>46:00–48:00｜</strong>指出页面标题、评论、画面，前两者与媒体资源可以走不同链路。揭示边缘节点之后，再解释缓存、距离和源站带宽。地名仅用来展示地理分布。</p>' }),
    teaching({ chapter: 5, title: '为什么可以直接拖动视频进度条？', arch: media,
        body: `<div class="stack"><p class="visual-label">教学播放器 · 每段 4 秒 · 连续示意帧</p>${[2, 6].map((position,i) => stepOnly(i, `${filmstrip(position)}<p class="caption" style="margin-top:16px">灰色：已越过　蓝框：播放位置　绿线：已缓冲</p>`)).join('')}<div class="seek-label"><span>拖动进度条</span><span><output data-step-values="第 3 段 · 8s|第 7 段 · 24s">第 3 段 · 8s</output> / 32s</span></div><input class="seek-input" type="range" value="0" min="0" max="1" data-step-slider aria-label="视频播放位置，8 秒或 24 秒">${stepButtons('跳到 24s')}${note('直接请求新位置附近的数据，不必先下载中间内容。')}</div>`,
        notes: '<p><strong>48:00–50:00｜</strong>如果现场网络稳定，可拖一次真实播放器；否则使用本页。说明缓冲是已拉到还没播放的数据，灰色只代表越过，不保证下载或播放。实现也可用 HTTP Range，不把 B 站固定到单一实现。</p>' }),
    teaching({ chapter: 5, title: '为什么网络不好时画质会自动降低？', arch: { stage: 'S9' },
        body: `<div class="stack"><p class="visual-label">同一视频，不同码率版本 · 示意曲线</p>${stepOnly(0, bandwidth(false))}${stepOnly(1, bandwidth(true))}${stepButtons('切换自适应码率')}${note('降低码率，就是减少每秒需要下载的数据量。')}</div>`,
        notes: '<p>切换前问：带宽跌破所选码率会怎样？如果缓冲不足，就可能卡住。然后揭示降档，说明带宽恢复后可以择机升档，不要求播放器每次波动都立即切换。画质与实际码率没有固定的一一对应关系。</p>' }),
    teaching({ chapter: 5, title: '点播、直播、连麦有什么区别？', arch: media,
        body: `<div class="stack"><p class="visual-label">共用同一个时间参照 · 圆点标出播放位置</p>${timeRows}<p class="caption">时间差仅为示意，不代表任何平台的固定延迟。</p>${note('普通直播允许落后一会儿；实时连麦要留得出接话的时间。')}</div>`,
        notes: '<p><strong>50:00–53:00｜</strong>三条时间轴对齐。点播的“未来”是播放进度之后的既有内容；直播和连麦没有预先拍好的未来。让听众想象一句问话等十秒才得到答复。</p>' }),
    teaching({ chapter: 5, title: '丢掉一个数据包，究竟应不应该等？', arch: media,
        body: `<div class="stack"><p class="visual-label">同样缺少 02，目标不一样</p>${stepOnly(0, `<div class="stack">${packetRows(0)}</div>`)}${[1,2].map((n) => stepOnly(n, `<div class="stack">${packetRows(1)}</div>`)).join('')}${stepButtons('比较处理策略')}${stepOnly(2, '<p class="caption"><strong>协议放在最后：</strong>TCP 提供可靠有序字节流；UDP 本身不保证到达或顺序，上层可按时限重传或纠错。</p>')}${note('决定是否等待的是内容和时限，不是协议的名字。')}</div>`,
        notes: '<p>先别说 TCP 或 UDP。让大家在文件下载和通话中分别选策略；播得上仍然可以重传或纠错，迟到画面则可补偿或跳过。最后揭示术语，不把可靠性与某个协议简单绑定。</p>' }),
];
