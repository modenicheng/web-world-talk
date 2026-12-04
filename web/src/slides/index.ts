/* ===========================================
   幻灯片清单
   增删页面只改这里：顺序 = 播放顺序

   2026-12-05：旧 38 个页面模块已全部移除，准备重做。
   讲稿与大纲保留在工作区根目录：
   - report-outline.md（讲座大纲，未动）
   - speaker-notes.md / 完整逐字稿.md（讲稿，未动）
   =========================================== */

import type { Slide } from '../core/types.js';

// 占位页：deck 引擎要求至少一页（slides[current]），清空期间用它撑住骨架
const placeholder: Slide = {
    title: '空白占位页',
    accent: 'tab',
    url: 'localhost:5173',
    section: '',
    html: `
  <div class="page" style="display:grid;place-items:center;height:100%">
    <div style="text-align:center">
      <div class="eyebrow reveal">Deck 已清空 · 等待重做</div>
      <h1 class="h1 reveal" data-delay="1" style="font-size:88px;margin:32px 0 40px">从新的 <span class="mark">01-cover.ts</span> 开始</h1>
      <p class="lead reveal" data-delay="2">新建页面模块 → 在这里登记 → npm run dev 预览</p>
    </div>
  </div>`,
    notes: `<p>占位页：旧幻灯片内容已清空。大纲在 report-outline.md，旧讲稿在 speaker-notes.md 与逐字稿 md，均未删除。</p>`,
};

export default [placeholder];
