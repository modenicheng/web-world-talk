// 手机视口检查：确认整页等比缩放、不重排、不溢出
import { chromium } from 'playwright';

const browser = await chromium.launch();
const devices = [
    { name: 'iphone-14', w: 390, h: 844 },
    { name: 'ipad', w: 820, h: 1180 },
    { name: 'laptop-small', w: 1280, h: 720 },
];

for (const d of devices) {
    const page = await browser.newPage({ viewport: { width: d.w, height: d.h }, deviceScaleFactor: 2 });
    await page.goto('http://127.0.0.1:5173/?t=' + Date.now(), { waitUntil: 'networkidle' });
    await page.evaluate(() => document.dispatchEvent(new CustomEvent('deck:goto', { detail: 24 })));
    await page.waitForTimeout(1500);
    const info = await page.evaluate(() => {
        const stage = document.getElementById('deckStage');
        const r = stage.getBoundingClientRect();
        const first = document.querySelector('.slide.active');
        const fr = first?.getBoundingClientRect();
        return {
            ratio: +(r.width / r.height).toFixed(4),
            stageW: Math.round(r.width), stageH: Math.round(r.height),
            slideRatio: fr ? +(fr.width / fr.height).toFixed(4) : null,
            docScrollW: document.documentElement.scrollWidth,
            docScrollH: document.documentElement.scrollHeight,
        };
    });
    console.log(d.name, JSON.stringify(info));
    await page.screenshot({ path: `qa-shots/device-${d.name}.png` });
    await page.close();
}
await browser.close();
