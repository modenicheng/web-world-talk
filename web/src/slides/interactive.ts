/* === 开场与问答：现场入口须经彩排；未配置时使用明确标注的兜底 === */
import '../../styles/interaction.css';
import { teaching, compare, flow, tile, note, stepOnly, stepButtons } from './_templates.js';

const choices = ['Chrome', 'Edge', 'Safari', 'Firefox', '其他'];
const manualPoll = `<div class="poll-panel" data-manual-poll><h2>现场举手 · 手动计票</h2><p>已手记 <output data-poll-total>0</output> 票</p>
    <div class="poll-bars">${choices.map((choice) => `<label class="poll-bar"><span>${choice}</span><span class="poll-track" aria-hidden="true"><i></i></span><input type="number" min="0" max="99999" step="1" value="0" aria-label="${choice} 票数"></label>`).join('')}</div></div>`;
const hookBars = (changed: boolean) => `<div class="poll-bars">${[10 + Number(changed), 4, 2].map((n, i) => `<div class="poll-bar"><span>${choices[i]}</span><div class="poll-track"><i style="--count:${n / 12 * 100}%"></i></div><output>${n}</output></div>`).join('')}</div>`;

export const opening = [
    teaching({ chapter: 0, layout: 'interactive', title: '你平时最常使用哪个浏览器？',
        body: `<div data-opening-poll>${manualPoll}</div>`,
        notes: '<p><strong>00:00–02:30｜</strong>扫码和投票留约 1 分钟。先核验场次、网络、一次投票限制和实时统计，再展示入口。没有已验收场次就举手，把票数手记进输入框，不把手记说成实时后台数据。</p><p>下一页只问“为什么大屏跟着变”，暂不画中间链路。</p>' }),
    teaching({ chapter: 0, title: '我点了一下，为什么你的屏幕也变了？', arch: { stage: 'hook' },
        body: `<div class="stack"><p class="visual-label">重放开场现象 · 票数示意</p>${stepOnly(0, compare(tile('我在手机上选了 Chrome', '还未提交', 'client'), hookBars(false)))}${stepOnly(1, compare(tile('手机发出一次选择', '同一时刻，大屏数字出现变化', 'client'), hookBars(true)))}${stepButtons('提交一票')}${note('两块屏幕之间，发生了什么？')}</div>`,
        notes: '<p>如果现场已看到联动，只推进一次示意。看向两块屏幕，在问号处停顿，不提前揭开后端、数据与网络。</p>' }),
    teaching({ chapter: 0, title: '互联网、Web、浏览器是一回事吗？', arch: { stage: 'S0', omit: ['local-file'], focus: ['browser'], label: '先认识浏览器' },
        body: `<div class="stack"><p class="visual-label">同一公开稿件可在两种客户端打开</p>${compare(tile('B 站网页', '浏览器打开 Web 页面', 'client'), tile('B 站 App', 'App 直接连接应用服务', 'client'))}
          <div><p class="visual-label">共用通信基础，不等于都叫 Web</p>${flow(tile('互联网', '连接不同网络', 'net'), tile('Web', '提供网页与网站服务', 'app'), tile('浏览器', '打开、呈现网页', 'client'))}</div>${note('搜索引擎是 Web 上的一类服务；知道网址，不必先搜索。')}</div>`,
        notes: '<p><strong>02:30–05:00｜</strong>如有同一稿件的网页与 App 截图，切屏不超过 30 秒。网页与 App 可以接入同一服务体系，不断言具体接口或客户端实现相同。转到第一幕，先从一份文件开始。</p>' }),
];

export const questionSlide = teaching({ chapter: 6, layout: 'interactive', title: '你还有什么想弄明白的问题？',
    body: `<div class="poll-entry" data-question-entry><p class="mini-heading">举手提问</p></div>`,
    notes: '<p><strong>55:00–60:00｜</strong>先读两三个筛过的问题，再邀请现场提问。</p>' });

export function bindManualPoll(): void {
    const host = document.querySelector<HTMLElement>('[data-manual-poll]');
    if (!host) return;
    const inputs = Array.from(host.querySelectorAll('input'));
    const tracks = Array.from(host.querySelectorAll<HTMLElement>('.poll-track i'));
    const output = host.querySelector<HTMLOutputElement>('[data-poll-total]');
    const update = () => {
        const counts = inputs.map((input) => Math.max(0, Math.min(99999, Math.floor(Number(input.value) || 0))));
        const max = Math.max(1, ...counts);
        counts.forEach((n, i) => tracks[i].style.setProperty('--count', `${n / max * 100}%`));
        if (output) output.value = String(counts.reduce((sum, n) => sum + n, 0));
    };
    host.addEventListener('input', update);
    update();
}
