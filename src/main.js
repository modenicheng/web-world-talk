/* ===========================================
   ENTRY
   样式按顺序引入：base → theme → components → 页面特定
   =========================================== */
import '../styles/base.css';
import '../styles/theme.css';
import '../styles/components.css';
import '../styles/layouts.css';
import '../styles/overview.css';

import slides from './slides/index.js';
import { mountDeck } from './core/deck.js';

console.debug('[deck] mounting', slides.length, 'slides');
const deck = mountDeck(slides);

// 暴露给幻灯片内脚本与调试使用（window + DOM 双通道，兼容隔离环境）
window.__deck = deck;
document.documentElement.dataset.deckReady = '1';
document.documentElement.dataset.notes = JSON.stringify(deck.notesSnapshot);
// 事件桥使用 1-based 页码（与界面上显示的页码一致）
document.addEventListener('deck:goto', (e) => deck.go(Number(e.detail) - 1));
console.debug('[deck] mounted, __deck ready');
