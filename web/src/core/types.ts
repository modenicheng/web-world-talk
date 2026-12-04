/* ===========================================
   共享类型 — 幻灯片数据结构与 deck 对外 API
   =========================================== */

/** 由章节模块登记的单页幻灯片。 */
export interface Slide {
    /** 页面标题（总览 aria-label、讲稿面板标题用） */
    title: string;
    /** 总览中的幕名或小节名 */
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
