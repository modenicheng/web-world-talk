/* ===========================================
   PAGE TEMPLATES — 整页版式
   每页只传内容；页码/进度由外层统一处理
   =========================================== */
import { eyebrow } from './_helpers.js';

/** standardPage 参数 */
interface StandardPageOpts {
    pageClass?: string;
    body?: string;
}

/** divider 参数 */
interface DividerOpts {
    num: string;
    title: string;
    sub?: string;
}

/** bigStatement 参数 */
interface BigStatementOpts {
    label?: string;
    headline: string;
    lead?: string;
}

/** imageSlide 参数 */
interface ImageSlideOpts {
    img: string;
    caption?: string;
    headline?: string;
    side?: 'left' | 'right' | 'center';
    imgMax?: number;
    imgWidth?: number;
}

/**
 * 标准页：只有内容区。
 * 顶部细条（地址 + 幕名）和底部进度条由 index.html 统一挂载，
 * 不再给每页画浏览器大框。
 */
export function standardPage({ pageClass = '', body = '' }: StandardPageOpts = {}): string {
    return `<div class="page ${pageClass}">${body}</div>`;
}

/** 章节页 */
export function divider({ num, title, sub = '' }: DividerOpts): string {
    return standardPage({
        body: `
      <div class="divider-body">
        <div class="divider-num reveal">${num}</div>
        <div class="divider-title reveal" data-delay="1">${title}</div>
        ${sub ? `<p class="divider-sub reveal" data-delay="2">${sub}</p>` : ''}
      </div>`,
    });
}

/** 大陈述页 */
export function bigStatement({ label, headline, lead = '' }: BigStatementOpts): string {
    return standardPage({
        body: `
      <div style="height:100%;display:flex;flex-direction:column;justify-content:center;gap:28px">
        ${label ? eyebrow(label) : ''}
        <h1 class="h1 reveal" data-delay="1" style="font-size:112px;line-height:1.12;max-width:1480px">${headline}</h1>
        ${lead ? `<p class="lead reveal" data-delay="2">${lead}</p>` : ''}
      </div>`,
    });
}

/** 梗图页：图片 + 标题（side: left/right/center）
 *  只限制 img 高度；figure 作为 inline-grid 包住图片和图注，图注左边自动贴图片左边。 */
export function imageSlide({ img, caption = '', headline = '', side = 'center', imgMax = 560, imgWidth }: ImageSlideOpts): string {
    const fig = `<figure class="meme reveal" data-delay="1"${imgWidth ? ` style="width:${imgWidth}px"` : ''}>
        <img src="${img}" alt="${caption}" style="max-height:${imgMax}px${imgWidth ? ';width:100%;object-fit:contain' : ''}" />
        ${caption ? `<figcaption>${caption}</figcaption>` : ''}
      </figure>`;
    const head = headline
        ? `<h1 class="h1 h1--md reveal" data-delay="2">${headline}</h1>`
        : '';
    const row = side === 'center'
        ? `<div style="height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px">${fig}${head}</div>`
        : side === 'left'
        ? `<div style="height:100%;display:grid;grid-template-columns:auto 1fr;align-items:center;gap:80px">${fig}${head}</div>`
        : `<div style="height:100%;display:grid;grid-template-columns:1fr auto;align-items:center;gap:80px">${head}${fig}</div>`;
    return standardPage({ body: row });
}
