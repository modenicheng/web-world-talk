/* === 开场互动：现场入口须经彩排；未配置时使用明确标注的兜底 === */
import '../../styles/interaction.css';
import { outlineIcon } from './_icons.js';
import { teaching, compare, tile, note, stepOnly } from './_templates.js';

const choices = ['Chrome', 'Edge', 'Safari', 'Firefox', '其他'];
const manualPoll = `<div class="poll-panel" data-manual-poll><h2>现场举手 · 手动计票</h2><p>已手记 <output data-poll-total>0</output> 票</p>
    <div class="poll-bars">${choices.map((choice) => `<label class="poll-bar"><span>${choice}</span><span class="poll-track" aria-hidden="true"><i></i></span><input type="number" min="0" max="99999" step="1" value="0" aria-label="${choice} 票数"></label>`).join('')}</div></div>`;
const hookIcons = ['brand-chrome', 'brand-edge', 'brand-safari'] as const;
const hookBars = `<div class="poll-bars hook-bars">${[10, 4, 2].map((n, i) => `<div class="poll-bar"><span class="hook-browser">${outlineIcon(hookIcons[i])}${choices[i]}</span><div class="poll-track"><i style="--count:${n / 12 * 100}%${i === 0 ? `;--count-next:${(n + 1) / 12 * 100}%` : ''}"></i></div><output${i === 0 ? ' data-step-values="10|11"' : ''}>${n}</output></div>`).join('')}</div>`;

export const opening = [
    // P01
    teaching({ chapter: 0, layout: 'interactive', title: '平时最常使用哪个浏览器？',
        body: `<div data-opening-poll>${manualPoll}</div>`,
        notes: '<p><strong>00:00–02:00｜</strong>扫码和投票留约 1 分钟。先核验场次、网络、一次投票限制和实时统计，再展示入口。没有已验收场次就举手，把票数手记进输入框，不把手记说成实时后台数据。</p><p>下一页只问“手机点一下，大屏为什么跟着变”，暂不揭开中间链路。</p>' }),
    // P02
    teaching({ chapter: 0, title: '手机点了一下，为什么大屏也跟着变了？', arch: { stage: 'hook' },
        body: `<div class="stack"><p class="visual-label">重放开场的一票</p>${compare(stepOnly(0, tile('手机上选中 Chrome', '还未提交', 'client')) + stepOnly(1, tile('手机发出一次选择', '大屏统计多了一票', 'client')), hookBars)}${note('两台设备之间没有直接连线，中间发生了什么？')}</div>`,
        notes: '<p><strong>02:00–03:00｜</strong>如果现场已看到联动，只推进一次示意。看向两块屏幕，在问号处停顿：手机没有连大屏，几十部手机同时点也能凑出同一份结果，如果再把这套页面给更多人用，后面还会碰到哪些问题？</p>' }),
    // P03
    teaching({ chapter: 0, title: '互联网、Web 和浏览器分别指什么？', arch: { stage: 'S0', omit: ['local-file'], focus: ['browser'], label: '先从浏览器看起' },
        body: `<div class="stack cropped-tile-icons">
          <p class="visual-label">拆解投票之前，先区分三层常见概念</p>
          <div class="concept-layers">
            <div class="concept-layer concept-layer--top">${tile('浏览器', '装在设备上、负责获取并呈现网页的程序', 'client', 'browser')}</div>
            <div class="concept-layer concept-layer--mid">${tile('Web（万维网）', '建立在互联网之上的网页与网站服务体系', 'app', 'file-code')}</div>
            <div class="concept-layer concept-layer--base">${tile('互联网', '把各地计算机与网络连接起来的通信基础', 'net', 'world')}</div>
          </div>
          ${note('搜索引擎也是 Web 上的一项服务，负责检索网页；已知网址时，不必先搜索。')}</div>`,
        notes: '<p><strong>03:00–04:30｜</strong>用自底向上的三层叠放说明承载关系：互联网是底层通信路网，Web 是跑在这套路网上的网页服务体系，浏览器是设备端用来打开网页的程序。一分钟讲清即可，避免打断刚立起的投票悬念。转入第一幕：先从一份最简单的网页文件开始。</p>' }),
];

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
