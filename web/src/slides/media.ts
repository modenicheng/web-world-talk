/* === 第五幕：沿同一条媒体路径解释分段、时间与丢包取舍 === */
import '../../styles/media.css';
import type { Architecture } from './architecture.js';
import { teaching, stepOnly, flow, tile, note } from './_templates.js';

const media: Architecture = { stage: 'S9', focus: ['frontend', 'cdn', 'frontend-cdn', 'media-origin', 'cdn-media-origin'], label: '音视频沿边缘分发路径按需传输' };
const svg = (height: number, alt: string, content: string) => `<svg class="media-diagram" viewBox="0 0 1000 ${height}" role="img" aria-label="${alt}">${content}</svg>`;

function filmframe(index: number): string {
    const train = 9 + index * 9;
    return `<svg viewBox="0 0 120 62" aria-hidden="true"><rect width="120" height="62" fill="#deebed"/><circle cx="${102 - index * 4}" cy="15" r="7" fill="#e1bc77"/><path d="M0 42 24 22 55 44 85 24 120 43V62H0" fill="#9fb5a4"/><path d="M0 52H120" stroke="#66818a"/><rect x="${train}" y="43" width="34" height="11" rx="2" fill="#315871"/><path d="M${train + 5} 47h18" stroke="#f4f2e8" stroke-width="3"/></svg>`;
}
function filmstrip(): string {
    return `<div class="filmstrip">${Array.from({ length: 8 }, (_, i) => `<div class="film-segment">${filmframe(i)}<span>${i * 4}s</span></div>`).join('')}<div class="film-playhead" aria-hidden="true"></div></div>`;
}

const deliveryVisual = svg(312, '点播可在录好的片段之间跳转；普通直播从主播单向传给观众，画面缓冲后才播放；实时连麦双向传输，收到问话就能接话。', `
  <path d="M14 98H986 M14 199H986" class="delivery-rule"/>
  <g class="delivery-lane delivery-vod">
    <text class="delivery-title" x="14" y="44">点播</text>
    <text class="delivery-detail" x="14" y="71">整部已录好，可以跳着看</text>
    ${Array.from({ length: 8 }, (_, i) => `<rect class="delivery-box" x="290" y="39" width="78" height="35" rx="3" transform="translate(${i * 87} 0)"/>`).join('')}
    <path class="delivery-track delivery-seek" d="M416 30Q634 -4 851 30m-5-5 5 5-6 3"/>
    <path class="delivery-cursor" d="M409 43h14l-7 9z M416 51v17"/>
  </g>
  <g class="delivery-lane delivery-live">
    <text class="delivery-title" x="14" y="143">普通直播</text>
    <text class="delivery-detail" x="14" y="170">主播单向发，观众稍后看</text>
    <path class="delivery-track" d="M410 150H548m-7-5 7 5-7 5 M732 150H870m-7-5 7 5-7 5"/>
    <rect class="delivery-box" x="290" y="128" width="120" height="44" rx="3"/>
    <rect class="delivery-box" x="548" y="123" width="184" height="54" rx="3"/>
    <rect class="delivery-box" x="870" y="128" width="107" height="44" rx="3"/>
    <text class="delivery-node" x="350" y="156">主播</text>
    <text class="delivery-node" x="640" y="145">缓冲后再播</text>
    <path class="delivery-track delivery-buffer" d="M578 161H702m-7-5 7 5-7 5"/>
    <text class="delivery-node" x="924" y="156">观众</text>
    <path class="delivery-track" d="M548 150h14v11h16 M702 161h16v-11h14"/>
    <circle class="delivery-packet delivery-frame" cx="420" cy="150" r="6"/>
  </g>
  <g class="delivery-lane delivery-rtc">
    <text class="delivery-title" x="14" y="245">实时连麦</text>
    <text class="delivery-detail" x="14" y="272">双向传，才能及时接话</text>
    <path class="delivery-track" d="M410 242H870m-7-5 7 5-7 5 M870 266H410m7-5-7 5 7 5"/>
    <rect class="delivery-box" x="290" y="222" width="120" height="64" rx="3"/>
    <rect class="delivery-box" x="870" y="222" width="107" height="64" rx="3"/>
    <text class="delivery-node" x="350" y="260">甲</text><text class="delivery-node" x="924" y="260">乙</text>
    <text class="delivery-traffic" x="640" y="232">甲问</text><text class="delivery-traffic" x="640" y="287">乙答</text>
    <circle class="delivery-packet delivery-question" cx="420" cy="242" r="6"/>
    <circle class="delivery-packet delivery-reply" cx="860" cy="266" r="6"/>
  </g>`);

function packetRows(resolved: boolean): string {
    const row = (caption: string, realtime: boolean) => `<div><p class="visual-label">${caption}</p>${flow(tile('01', '已到达', 'net'), tile('02', !resolved ? '× 缺失' : realtime ? '过期，跳过' : '重传补齐', resolved && !realtime ? 'app' : 'fault'), tile('03', !resolved ? '已到达' : realtime ? '按时播放' : '按序交付', resolved ? 'app' : 'net'))}</div>`;
    return row('文件下载 · 完整交付', false) + row('实时连麦 · 播放时限优先', true);
}

export const mediaSlides = [
    teaching({ chapter: 5, title: '为什么可以直接拖动视频进度条？', arch: media,
        body: `<div class="stack" data-step-still>
          <p class="visual-label">教学播放器 · 每段 4 秒 · 连续示意帧</p>
          ${filmstrip()}<p class="caption">灰色：已越过　蓝框：播放位置　绿线：已缓冲</p>
          <div class="seek-label"><label for="film-seek">拖动进度条</label>
            ${stepOnly(0, '第 3 段 · 8s / 32s')}${stepOnly(1, '第 7 段 · 24s / 32s')}
          </div>
          <input id="film-seek" class="seek-input" type="range" value="0" min="0" max="1" data-step-slider aria-label="视频播放位置，左侧 8 秒，右侧 24 秒">
          ${note('视频经 CDN 分发，拖动时直接请求新位置附近的数据，不必下完中间内容。')}
        </div>`,
        notes: '<p><strong>47:30–49:30｜</strong>承接第四幕讲过的 CDN：B 站页面上的标题、评论走业务接口，视频本身走 CDN 边缘分发；这也是为什么有时视频还能播、评论区却刷不出来。但就算有 CDN，一部两小时几 GB 的视频也不可能等全部下完再播。</p><p>如果现场网络稳定，可拖一次真实播放器；否则使用本页。说明缓冲是已拉到还没播放的数据，灰色只代表越过，不保证下载或播放。实现可用预切片或 HTTP Range，不把 B 站固定到单一实现。</p>' }),
    teaching({ chapter: 5, title: '点播、直播、连麦有什么区别？',
        body: `<div class="stack" data-step-still>
          ${['比较三种视频是怎么到你面前的', '点播：直接跳到后面已经录好的片段', '普通直播：新画面先在缓冲区等一会儿，再播放', '实时连麦：甲问一句，乙收到后马上答'].map((label, i) => stepOnly(i, `<p class="visual-label">${label}</p>`)).join('')}
          ${deliveryVisual}${note('普通直播允许落后一会儿；实时连麦要留得出接话的时间。')}
        </div>`,
        notes: '<p><strong>49:30–51:30｜</strong>先比较三条路径，再逐步演示：点播的整部内容已经存在，播放头可以直接跳到后面；普通直播边拍边发，播放器留出缓冲再播，也能借分发节点服务很多观众；连麦的问话和回答沿相反方向传输，两边都要尽快收到，才接得上话。动画时长仅作示意。</p>' }),
    teaching({ chapter: 5, title: '丢掉一个数据包，究竟应不应该等？', arch: { stage: 'S9', focus: ['frontend', 'cdn', 'frontend-cdn'], label: '不同业务对完整性与时效性的取舍' },
        body: `<div class="stack"><p class="visual-label">同样缺少 02，目标不一样</p>${[false, true].map((resolved, i) => stepOnly(i, `<div class="stack">${packetRows(resolved)}</div>`)).join('')}${note('文件要交付完整；实时画面过了播放时限，就不必再等。')}</div>`,
        notes: '<p><strong>51:30–53:00｜</strong>让大家在文件下载和通话中分别选策略。文件缺的部分必须补齐；实时画面赶得上播放时可以补齐，迟到则可以补偿或跳过。</p>' }),
];
