// 逐页激活后测量最小字号文本的对比度（WCAG 阈值：正文 4.5:1，大字 3:1）
import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.goto('http://127.0.0.1:5173/?t=' + Date.now(), { waitUntil: 'networkidle' });
await page.waitForTimeout(600);

const total = await page.evaluate(() => document.querySelectorAll('.slide').length);
const rows = [];

for (let i = 1; i <= total; i++) {
    await page.evaluate((n) => document.dispatchEvent(new CustomEvent('deck:goto', { detail: n })), i);
    await page.waitForTimeout(1100);

    const r = await page.evaluate(() => {
        const lum = (c) => {
            const f = (v) => {
                v /= 255;
                return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
            };
            return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
        };
        const parse = (s) => {
            const m = s.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/);
            return m ? [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]] : null;
        };
        const ratio = (a, b) => {
            const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
            return (l1 + 0.05) / (l2 + 0.05);
        };
        const bgOf = (el) => {
            let n = el;
            while (n && n !== document.documentElement) {
                const c = parse(getComputedStyle(n).backgroundColor);
                if (c && c[3] > 0.9) return c.slice(0, 3);
                n = n.parentElement;
            }
            return [238, 237, 232];
        };

        const s = document.querySelector('.slide.active');
        let worst = null;
        s.querySelectorAll('*').forEach((el) => {
            if (el.children.length) return;
            const txt = el.textContent?.trim();
            if (!txt) return;
            const cs = getComputedStyle(el);
            if (cs.visibility !== 'visible' || cs.opacity === '0') return;
            const fg = parse(cs.color);
            if (!fg) return;
            const size = parseFloat(cs.fontSize);
            const weight = Number(cs.fontWeight) || 400;
            const large = size >= 24 || (size >= 18.66 && weight >= 700);
            const need = large ? 3 : 4.5;
            const got = ratio(fg.slice(0, 3), bgOf(el));
            const margin = got / need;
            if (!worst || margin < worst.margin) {
                worst = { margin: +margin.toFixed(2), actual: +got.toFixed(1), need, size, text: txt.slice(0, 16) };
            }
        });
        return worst;
    });
    rows.push({ i, ...r });
}

await browser.close();

const fails = rows.filter((x) => x.margin < 1);
console.log(`共 ${rows.length} 页；不达标 ${fails.length} 页`);
fails.forEach((f) => console.log('  ✗ 第', f.i, '页', JSON.stringify(f)));
const tight = [...rows].sort((a, b) => a.margin - b.margin).slice(0, 5);
console.log('\n最紧的 5 页：');
tight.forEach((f) => console.log('  ', f.i, JSON.stringify(f)));
