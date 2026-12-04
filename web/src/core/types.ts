/* ===========================================
   共享类型 — 幻灯片数据结构与 deck 对外 API
   =========================================== */

/** 章节色标记：决定顶栏/进度条颜色（对应 deck.ts 的 ACCENT_COLOR） */
export type SlideAccent = 'tab' | 'req' | 'ok' | 'link' | 'warn';

/** 单页幻灯片：每页一个模块，导出一个 Slide 对象 */
export interface Slide {
    /** 页面标题（总览 aria-label、讲稿面板标题用） */
    title: string;
    /** 章节色，缺省 'tab' */
    accent?: SlideAccent;
    /** 顶部地址栏显示的 URL（演示用假地址） */
    url?: string;
    /** 顶部地址栏右侧的幕名/小节名 */
    section?: string;
    /** 页面 HTML；{{page}} / {{total}} 占位符在渲染时替换 */
    html: string;
    /** 讲稿备注（HTML 片段），N 键面板与 export 用 */
    notes?: string;
}

/** 讲稿快照里的一页 */
export interface NotesEntry {
    page: number;
    title: string;
    notes: string;
}

/** mountDeck 返回的 deck 控制器（供页内演示脚本与调试用） */
export interface DeckApi {
    go(index: number, opts?: { silent?: boolean }): void;
    next(): void;
    prev(): void;
    readonly index: number;
    readonly total: number;
    onAdvance(fn: () => void): void;
    el(i: number): HTMLElement;
    readonly notesSnapshot: NotesEntry[];
}
