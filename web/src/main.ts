/* ===========================================
   ENTRY
   样式按顺序引入：base → theme → components → 页面特定
   =========================================== */
import '../styles/viewport-base.css';
import '../styles/deck.css';

import slides from './slides/index.js';
import { mountSlidePoll } from './live-poll.js';
import { bindManualPoll } from './slides/interactive.js';
import { mountDeck } from './core/deck.js';
import type { DeckApi } from './core/types.js';

console.debug('[deck] mounting', slides.length, 'slides');
const deck: DeckApi = mountDeck(slides);
bindManualPoll();

document.getElementById('deckStage')?.addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>('[data-local-choice]');
    const answer = button?.parentElement?.querySelector<HTMLElement>('.preview-answer');
    if (!button || !answer) return;
    answer.hidden = false;
    button.setAttribute('aria-pressed', 'true');
});

// 暴露给幻灯片内脚本与调试使用（window + DOM 双通道，兼容隔离环境）
declare global {
    interface Window {
        __deck: DeckApi;
        [key: string]: unknown;
    }
}
window.__deck = deck;
mountSlidePoll();
document.documentElement.dataset.deckReady = '1';
document.documentElement.dataset.notes = JSON.stringify(deck.notesSnapshot);
// 事件桥使用 1-based 页码（与界面上显示的页码一致）
document.addEventListener('deck:goto', (e) => deck.go(Number((e as CustomEvent).detail) - 1));
console.debug('[deck] mounted, __deck ready');
