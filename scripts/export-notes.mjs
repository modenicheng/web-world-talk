// 从运行中的幻灯片页面抽取每页讲稿，生成 Markdown 讲稿本
// 用法：先 npm run dev（默认 5173 端口），再 node scripts/export-notes.mjs
import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';

const URL = (process.env.DECK_URL || 'http://127.0.0.1:5173/').replace(/\/?$/, '/');

const stripTags = (s) =>
    s
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/p>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/&nbsp;/g, ' ')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&')
        .replace(/\n{3,}/g, '\n\n')
        .trim();

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(`${URL}?t=${Date.now()}`, { waitUntil: 'networkidle' });

// 页面把讲稿快照挂在 documentElement 的桥接属性上（绕开隔离环境拿不到 window）
const data = await page.evaluate(() => {
    try {
        return JSON.parse(document.documentElement.dataset.notes || 'null');
    } catch {
        return null;
    }
});
await browser.close();

if (!data || !data.length) {
    console.error('没能拿到讲稿：页面没有暴露 notes 快照。');
    process.exit(1);
}

let md = `# 讲稿本 · 理解 Web 世界\n\n约 55 分钟 · ${data.length} 页 · 低密度主讲\n\n> 每页的口头提示，不是逐字稿。\n\n---\n\n`;
for (const s of data) {
    md += `## ${String(s.page).padStart(2, '0')}. ${s.title}\n\n`;
    md += s.notes ? stripTags(s.notes) + '\n\n' : '（无备注）\n\n';
}
writeFileSync('speaker-notes.md', md, 'utf8');
console.log(`已生成 speaker-notes.md（${data.length} 页）`);
