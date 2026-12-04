/* === 幻灯片母版与局部教学图元 === */
import '../../styles/architecture.css';
import type { Slide } from '../core/types.js';
import { architecture, type Architecture } from './architecture.js';

export const chapters = ['开场', '构建应用', '保存数据', '连接网络', '扩展服务', '传输视频', '总结与问答', '参考资料'] as const;
type Chapter = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
type Layout = 'standard' | 'demo' | 'case' | 'wide' | 'interactive';
type Tone = 'client' | 'net' | 'access' | 'app' | 'data' | 'fault';
interface TeachingSlide {
    title: string;
    chapter: Chapter;
    body: string;
    notes: string;
    arch?: Architecture | Architecture[];
    layout?: Layout;
    source?: string;
}

export const stepOnly = (n: number, html: string) => `<div class="step-only" data-when="${n}">${html}</div>`;
export const revealAt = (n: number, html: string) => `<div class="step-show" data-when="${n}">${html}</div>`;
export const compare = (left: string, right: string) => `<div class="comparison"><div>${left}</div><div>${right}</div></div>`;
export const flow = (...items: string[]) => `<div class="flow">${items.map((item, i) => `${i ? '<span class="flow-arrow" aria-hidden="true">→</span>' : ''}<div class="flow-item">${item}</div>`).join('')}</div>`;
export const tile = (label: string, detail = '', tone: Tone = 'net') => `<div class="tile tone-${tone}"><strong>${label}</strong>${detail ? `<span>${detail}</span>` : ''}</div>`;
export const note = (html: string) => `<p class="takeaway">${html}</p>`;
export const code = (html: string) => `<pre class="code-block"><code>${html}</code></pre>`;
export const stepButtons = (nextLabel = '下一步') => `<nav class="step-controls" aria-label="教学分步"><button type="button" data-step-action="reset">重置</button><button type="button" data-step-action="prev">上一步</button><span class="step-counter" aria-live="polite"></span><button type="button" data-step-action="next">${nextLabel}</button></nav>`;

export function teaching({ title, chapter, body, notes, arch, layout = 'standard', source }: TeachingSlide): Slide {
    const chapterName = chapters[chapter];
    const chapterLabel = chapter >= 1 && chapter <= 5 ? `第${'一二三四五'[chapter - 1]}幕 / ${chapterName}` : chapterName;
    const last = chapter >= 6 ? 5 : chapter;
    const segments = chapters.slice(1, 6).map((name, i) => {
        const current = chapter === i + 1;
        return `<span${current ? ' aria-current="step"' : ''} class="act${current ? ' current' : i + 1 <= last ? ' passed' : ''}"><i aria-hidden="true"></i><span>${name}</span></span>`;
    }).join('');
    const display = (frame: Architecture) => architecture(frame, layout === 'wide');
    // Adjacent frames may share a figure. The last figure stays up if body steps continue.
    const map = !arch ? '' : Array.isArray(arch) ? `<div class="arch-frames">${arch.map((frame, i) => {
        if (frame === arch[i - 1]) return '';
        const next = arch.findIndex((value, index) => index > i && value !== frame);
        const until = next < 0 ? '' : ` data-until="${next - 1}"`;
        return `<div class="step-range" data-when="${i}"${until}>${display(frame)}</div>`;
    }).join('')}</div>` : display(arch);
    return {
        title, section: chapterName, notes,
        html: `<article class="teaching layout-${layout}${map ? ' with-arch' : ''}">
          <header class="slide-head"><span>${chapterLabel}</span><span>理解 Web 世界 <i></i> 从一次投票到网络与音视频</span></header>
          <h1>${title}</h1>
          <div class="teaching-grid"><div class="slide-body">${body}${source ? `<p class="slide-source">${source}</p>` : ''}</div>${map ? `<aside class="slide-architecture" aria-label="当前系统架构">${map}</aside>` : ''}</div>
          <footer class="slide-foot"><div class="acts" aria-label="五幕进度">${segments}</div><span class="page-index">P{{page}} <span>/ {{total}}</span></span></footer>
        </article>`,
    };
}