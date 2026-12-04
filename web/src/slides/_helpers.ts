/* ===========================================
   SLIDE HELPERS — 幻灯片公共片段
   =========================================== */

/** 控制台日志行参数 */
export interface LogRow {
    /** 配色档位：info / ok / warn / err…（对应组件样式类） */
    lv: string;
    /** 显示的级别文字，如 INFO / OK */
    level: string;
    text: string;
    /** 右侧耗时文字，如 41ms */
    time?: string;
}

/** 小节标签（左上角一行） */
export function eyebrow(text: string): string {
    return `<div class="eyebrow reveal">${text}</div>`;
}

/** 控制台日志行 */
export function logRows(rows: LogRow[]): string {
    return rows
        .map(
            (r) => `<div class="row log-row"><span class="lv ${r.lv}">${r.level}</span><span>${r.text}</span><span class="t">${r.time || ''}</span></div>`
        )
        .join('');
}

/** 梗图（宽度跟图片走，图注贴左） */
export function meme(src: string, caption: string, alt = '', imgMax = 560): string {
    return `<figure class="meme"><img src="${src}" alt="${alt || caption}" style="max-height:${imgMax}px" /><figcaption>${caption}</figcaption></figure>`;
}
