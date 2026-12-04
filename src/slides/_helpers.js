/* ===========================================
   SLIDE HELPERS — 幻灯片公共片段
   =========================================== */

/** 小节标签（左上角一行） */
export function eyebrow(text) {
    return `<div class="eyebrow reveal">${text}</div>`;
}

/** 控制台日志行 */
export function logRows(rows) {
    return rows
        .map(
            (r) => `<div class="row log-row"><span class="lv ${r.lv}">${r.level}</span><span>${r.text}</span><span class="t">${r.time || ''}</span></div>`
        )
        .join('');
}

/** 梗图（宽度跟图片走，图注贴左） */
export function meme(src, caption, alt = '', imgMax = 560) {
    return `<figure class="meme"><img src="${src}" alt="${alt || caption}" style="max-height:${imgMax}px" /><figcaption>${caption}</figcaption></figure>`;
}
