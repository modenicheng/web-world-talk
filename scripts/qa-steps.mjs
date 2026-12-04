// 分步页面 QA：对含 .step-show 的页面，每个 step 截一张，输出到 qa-shots/steps/
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const URL = (process.env.DECK_URL || 'http://127.0.0.1:5173/').replace(/\/?$/, '/') + `?t=${Date.now()}`;
const OUT = 'qa-shots/steps';
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
await page.goto(URL, { waitUntil: 'networkidle' });
await page.waitForTimeout(800);

const total = await page.evaluate(() => document.querySelectorAll('.slide').length);

for (let i = 1; i <= total; i++) {
    await page.evaluate((n) => document.dispatchEvent(new CustomEvent('deck:goto', { detail: n })), i);
    await page.waitForTimeout(300);
    const maxStep = await page.evaluate(() => {
        const s = document.querySelector('.slide.active');
        let m = 0;
        s.querySelectorAll('.step-show').forEach((n) => { m = Math.max(m, Number(n.dataset.when) || 0); });
        return m;
    });
    if (!maxStep) continue;
    for (let st = 1; st <= maxStep; st++) {
        if (st > 1) {
            await page.keyboard.press('ArrowRight');
        }
        await page.waitForFunction(
            () => {
                const s = document.querySelector('.slide.active');
                const anims = s.getAnimations({ subtree: true });
                // 无限循环的（脉冲/闪烁）不算，其余必须播完
                return anims.every((a) => {
                    const it = a.effect?.getTiming?.().iterations;
                    if (it === Infinity) return true;
                    return a.playState === 'finished' || a.playState === 'idle';
                });
            },
            null,
            { timeout: 5000 }
        ).catch(() => {});
        await page.waitForTimeout(1500); // 让 animateMotion 跑一段，能看到包的位置
        const file = join(OUT, `${String(i).padStart(2, '0')}-s${st}.png`);
        await page.screenshot({ path: file });
        process.stdout.write(`${i}.${st} `);
    }
    console.log();
}
console.log('完成，输出在', OUT);
await browser.close();
