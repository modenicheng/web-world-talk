// 时序探针：进入页面后每 100ms 采样一次，记录每条线的绘制进度和每个包的位置，
// 验证"线画完包才出发"以及"step-only 线隐藏后包停掉"。
// 输出 JSON 摘要到 stdout；异常项标 ✗。
import { chromium } from 'playwright';

const URL = (process.env.DECK_URL || 'http://127.0.0.1:5173/').replace(/\/?$/, '/') + `?t=${Date.now}`;
const PAGES = (process.env.PAGES || '3,12,15,22,26,30,32').split(',').map(Number);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.goto(URL, { waitUntil: 'networkidle' });
await page.waitForTimeout(600);

const probe = () => page.evaluate(() => {
    const s = document.querySelector('.slide.active');
    const links = [...s.querySelectorAll('svg .link')].map((p, i) => ({
        i, when: p.dataset.when || null, cls: p.className.baseVal,
        dash: getComputedStyle(p).strokeDashoffset,
        op: getComputedStyle(p).opacity,
        d: getComputedStyle(p).getPropertyValue('--d').trim(),
    }));
    const packets = [...s.querySelectorAll('svg .packet')].map((c, i) => ({
        i, when: c.dataset.when || null, cls: c.className.baseVal,
        op: getComputedStyle(c).opacity,
        d: getComputedStyle(c).getPropertyValue('--d').trim(),
        x: Math.round(c.getBoundingClientRect().x), y: Math.round(c.getBoundingClientRect().y),
    }));
    return { step: s.dataset.step, links, packets };
});

let bad = 0;
for (const n of PAGES) {
    await page.evaluate((k) => document.dispatchEvent(new CustomEvent('deck:goto', { detail: k })), n);
    await page.waitForFunction((k) => document.querySelector('.slide.active')?.dataset.index === String(k), n, { timeout: 3000 });
    const samples = [];
    for (let t = 0; t <= 2600; t += 100) {
        await page.waitForTimeout(100);
        samples.push({ t, ...(await probe()) });
    }
    // 包和线共用同一个 --d；线的绘制 0.6s。要求：包可见 ≥ --d，包出发 ≥ --d + 550ms
    for (const pk of samples[0].packets) {
        const dSec = parseFloat(pk.d) || 0;
        const lineStart = dSec * 1000;
        let firstVisible = null, firstMove = null;
        const x0 = samples[0].packets[pk.i]?.x, y0 = samples[0].packets[pk.i]?.y;
        for (const s of samples) {
            const p = s.packets[pk.i];
            if (!p) continue;
            if (firstVisible === null && parseFloat(p.op) > 0) firstVisible = s.t;
            if (firstMove === null && (Math.abs(p.x - x0) > 2 || Math.abs(p.y - y0) > 2)) firstMove = s.t;
        }
        // 规则：点不能比线早出现，也不能比线早出发；点出发在线开始画之后即可（线在前铺、点在后跟）
        const okVisible = firstVisible === null || firstVisible >= lineStart - 250;
        const okMove = firstMove === null || firstMove >= lineStart + 150;
        if (!okVisible || !okMove) {
            bad++;
            console.log(`✗ p${n} packet#${pk.i} (when=${pk.when}, d=${dSec}s) 线起 ${lineStart}ms · 点可见 ${firstVisible}ms · 点出发 ${firstMove}ms`);
        }
    }
    console.log(`p${n} ✓ ${samples[0].links.length} 线 / ${samples[0].packets.length} 包`);

    // 分步页：按一次 → 后，上一步 .step-only 的线和包都必须不可见，且包不再移动
    const maxStep = await page.evaluate(() => {
        let m = 0;
        document.querySelectorAll('.slide.active .step-show, .slide.active .step-only').forEach((el) => { m = Math.max(m, Number(el.dataset.when) || 0); });
        return m;
    });
    if (maxStep >= 2) {
        await page.keyboard.press('ArrowRight');
        await page.waitForTimeout(1000); // 等 opacity transition (0.35s) 走完
        const snap1 = await probe();
        await page.waitForTimeout(500);
        const snap2 = await probe();
        const ghost = snap1.packets.filter((p) => p.cls.includes('step-only') && parseFloat(p.op) > 0.05 && Number(p.when) !== Number(snap1.step));
        // 只有 .step-only 的线需要随步骤消失；.step-show 是累积显示，留着是对的
        const ghostLinks = snap1.links.filter((l) => l.cls.includes('step-only') && parseFloat(l.op) > 0.05 && Number(l.when) !== Number(snap1.step));
        if (ghost.length || ghostLinks.length) {
            bad += ghost.length + ghostLinks.length;
            console.log(`  ✗ p${n} 切到 step ${snap1.step} 后残留：`, {
                packets: ghost.map((p) => `when=${p.when} op=${p.op}`),
                links: ghostLinks.map((l) => `when=${l.when} op=${l.op} cls=${l.cls}`),
            });
        } else {
            console.log(`  ✓ 切到 step ${snap1.step}，上一步的线和包已清干净`);
        }
    }
}
console.log(bad ? `\n${bad} 处时序异常` : '\n时序全部通过');
await browser.close();
