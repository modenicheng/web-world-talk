// 用 Playwright 把每页幻灯片截成 PNG，再拼成联系表供人工核对
// 需要先 npm i -D playwright，并 npx playwright install chromium
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const URL = (process.env.DECK_URL || 'http://127.0.0.1:5173/').replace(/\/?$/, '/') + `?t=${Date.now()}`;
const OUT = 'qa-shots';
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
await page.goto(URL, { waitUntil: 'networkidle' });
await page.evaluate(() => new Promise((r) => setTimeout(r, 1200)));

const total = await page.evaluate(() => document.querySelectorAll('.slide').length);
console.log(`找出 ${total} 页`);

for (let i = 1; i <= total; i++) {
    await page.evaluate((n) => document.dispatchEvent(new CustomEvent('deck:goto', { detail: n })), i);

    // 等目标页真正成为 active，且所有进场动画播完（最多 6s）
    await page.waitForFunction(
        (n) => {
            const s = document.querySelector(`.slide[data-index="${n}"]`);
            if (!s || !s.classList.contains('active')) return false;
            const anims = s.getAnimations({ subtree: true });
            return anims.every((a) => a.playState === 'finished' || a.playState === 'idle');
        },
        i,
        { timeout: 6000 }
    ).catch(() => {});
    // 等 SMIL 数据包出发（最晚的 --d + 0.6s begin），截图里才看得见包在线上
    await page.waitForTimeout(2600);

    // 兜底校验：当前页必须是第 i 页
    const activeIdx = await page.evaluate(
        () => document.querySelector('.slide.active')?.dataset.index
    );
    if (Number(activeIdx) !== i) {
        console.warn(`\n⚠ 第 ${i} 页未激活，当前是第 ${activeIdx} 页`);
    }

    const file = join(OUT, `${String(i).padStart(2, '0')}.png`);
    await page.screenshot({ path: file });
    process.stdout.write('.');
}
console.log('\n完成，输出在', OUT);

await browser.close();
