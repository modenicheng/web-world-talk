/* ===========================================
   DECK CONTROLLER — 翻页、缩放、讲稿、总览
   幻灯片来源：src/slides/index.ts 里的数组
   =========================================== */

import type { DeckApi, Slide, SlideAccent } from './types.js';

const STAGE_W = 1920;
const STAGE_H = 1080;

// 章节色 → 进度条 / 顶栏用的实际颜色
const ACCENT_COLOR: Record<SlideAccent, string> = {
    tab: '#1d4ed8',
    req: '#b03a0a',
    ok: '#0b6e4f',
    link: '#1d4ed8',
    warn: '#9a4406',
};

/** 必须存在的骨架元素；缺失直接抛错，避免静默拿到 null */
function requiredEl<T extends HTMLElement>(id: string): T {
    const el = document.getElementById(id);
    if (!el) throw new Error(`deck: missing #${id}`);
    return el as T;
}

export function mountDeck(slides: Slide[]): DeckApi {
    const stage = requiredEl<HTMLElement>('deckStage');
    const viewport = requiredEl<HTMLDivElement>('deckViewport');
    const counter = requiredEl<HTMLSpanElement>('ctlCounter');
    const notesPanel = requiredEl<HTMLDivElement>('notesPanel');
    const notesBody = requiredEl<HTMLDivElement>('notesBody');
    const notesTitle = requiredEl<HTMLSpanElement>('notesTitle');
    const btnNotes = requiredEl<HTMLButtonElement>('btnNotes');
    const helpOverlay = requiredEl<HTMLDivElement>('helpOverlay');
    const controls = requiredEl<HTMLElement>('deckControls');
    const topbarUrl = requiredEl<HTMLSpanElement>('topbarUrl');
    const topbarSection = requiredEl<HTMLSpanElement>('topbarSection');
    const topbarPage = requiredEl<HTMLSpanElement>('topbarPage');
    const progressFill = requiredEl<HTMLDivElement>('deckProgressFill');

    // --- 渲染幻灯片 ---
    const total = slides.length;
    const nodes = slides.map((slide, i) => {
        const el = document.createElement('section');
        el.className = 'slide';
        el.dataset.accent = slide.accent || 'tab';
        el.dataset.index = String(i + 1);
        // {{page}} / {{total}} 在渲染时替换，避免每页手写页码
        el.innerHTML = slide.html
            .replace(/\{\{page\}\}/g, String(i + 1).padStart(2, '0'))
            .replace(/\{\{total\}\}/g, String(total));
        el.setAttribute('aria-label', `${i + 1}. ${slide.title || ''}`);
        stage.appendChild(el);

        // 自动写入动画所需的计数：打字机字符数、柱/切片/流程/日志的序号
        el.querySelectorAll<HTMLElement>('.typed').forEach((t) => {
            t.style.setProperty('--chars', String([...t.textContent ?? ''].length));
        });
        el.querySelectorAll<HTMLElement>('.bar-fill').forEach((b, k) => b.style.setProperty('--i', String(k)));
        el.querySelectorAll<HTMLElement>('.slice-track').forEach((track) => {
            track.querySelectorAll<HTMLElement>('.slice').forEach((s, k) => s.style.setProperty('--i', String(k)));
        });
        el.querySelectorAll<HTMLElement>('.flow').forEach((flow) => {
            [...flow.children].forEach((c, k) => (c as HTMLElement).style.setProperty('--i', String(k)));
        });
        el.querySelectorAll<HTMLElement>('.console, .terminal, .req-list, .db-table').forEach((box) => {
            box.querySelectorAll<HTMLElement>('.log-row').forEach((r, k) => r.style.setProperty('--i', String(k)));
        });
        // SVG 连线：量出路径长度，交给 CSS 的 stroke-dashoffset 做"生长"
        // 本身就是虚线的路径不参与（会和 dasharray 冲突），直接显示
        el.querySelectorAll<SVGGeometryElement>('svg .link').forEach((p) => {
            if (p.hasAttribute('stroke-dasharray')) return;
            const len = Math.ceil(p.getTotalLength());
            p.style.setProperty('--len', String(len));
            p.style.strokeDasharray = String(len);
            p.style.strokeDashoffset = String(len);
        });
        return el;
    });

    let current = 0;
    let overviewOn = false;
    let onAdvance: (() => void) | null = null;
    let step = 0; // 当前页内的分步（0 = 尚未开始分步）

    const replayAnims = (root: ParentNode) => {
        root.querySelectorAll<HTMLElement>('.reveal, .log-row, .typed, .bar-fill, .slice-track .slice, .flow > *, svg .link, svg .packet, svg .link-dot, .blink, .step-show, .step-only').forEach((el) => {
            el.style.animation = 'none';
            void el.offsetWidth;
            el.style.animation = '';
        });
    };
    const maxStep = (el: ParentNode) => {
        let m = 0;
        el.querySelectorAll<HTMLElement>('.step-show, .step-only').forEach((n) => {
            m = Math.max(m, Number(n.dataset.when) || 0);
        });
        return m;
    };
    const setStep = (el: HTMLElement, n: number) => {
        const prevStep = step;
        step = n;
        el.dataset.step = String(n);
        // 可见性过渡的方向：
        //   · 这一步刚出现的（上一帧不可见、现在可见）→ 清掉内联 delay，让 CSS 的 transition-delay 生效，
        //     包就和自己的线同时出现
        //   · 其他（一直可见的、或要消失的）→ delay 0，要消失的立刻淡出
        const visibleAt = (node: HTMLElement, k: number) => {
            const when = Number(node.dataset.when) || 0;
            return node.classList.contains('step-only') ? when === k : when <= k;
        };
        el.querySelectorAll<HTMLElement>('.step-show, .step-only').forEach((node) => {
            const was = visibleAt(node, prevStep);
            const now = visibleAt(node, n);
            node.style.transitionDelay = now && !was ? '' : '0s';
        });
        // 分步里的 SVG 数据包：
        //   · 当前步（when === n）的包：按"线画完"的时间出发
        //   · .step-only 已隐藏的包：停掉，否则线没了点还在跑
        //   · 更早步骤累积显示的包：不碰，让它继续循环
        el.querySelectorAll<SVGAnimateMotionElement>('svg animateMotion').forEach((a) => {
            const host = a.closest('.step-show, .step-only');
            if (!host) return;
            const when = Number((host as HTMLElement).dataset.when) || 0;
            const isOnly = host.classList.contains('step-only');
            if (isOnly && when !== n) {
                // .step-only 已隐藏：把 SMIL 动画停掉，否则线没了点还在跑
                const a2 = a as unknown as { pauseElement?(): void; endElement?(): void };
                try { a2.pauseElement?.(); a2.endElement?.(); } catch { /* 不支持就算了，opacity 已经是 0 */ }
                return;
            }
            if (when === n) {
                const packet = a.parentElement as HTMLElement;
                const d = parseFloat(getComputedStyle(packet).getPropertyValue('--d')) || 0;
                const begin = d + 0.6;
                try {
                    a.beginElementAt(begin);
                } catch {
                    a.setAttribute('begin', `${begin}s`);
                }
            }
        });
    };

    // --- 舞台缩放：等比缩放，可留黑边，绝不重排内容 ---
    const fit = () => {
        const s = Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H);
        const x = (window.innerWidth - STAGE_W * s) / 2;
        const y = (window.innerHeight - STAGE_H * s) / 2;
        stage.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
    };
    fit();
    window.addEventListener('resize', fit);

    // --- 顶部细栏 / 进度条 同步 ---
    const syncChrome = () => {
        const s = slides[current];
        const color = ACCENT_COLOR[s.accent ?? 'tab'] ?? ACCENT_COLOR.tab;
        topbarUrl.textContent = s.url || 'vote.bitnp.net';
        topbarSection.textContent = s.section || '';
        topbarPage.textContent = `${current + 1} / ${total}`;
        document.documentElement.style.setProperty('--accent', color);
        progressFill.style.width = `${((current + 1) / total) * 100}%`;
        progressFill.style.background = color;
    };

    // --- 翻页 ---
    const go = (index: number, { silent = false }: { silent?: boolean } = {}) => {
        const nextIdx = Math.max(0, Math.min(index, nodes.length - 1));
        const activeEl = stage.querySelector('.slide.active');
        const activeIndex = activeEl ? Number((activeEl as HTMLElement).dataset.index) - 1 : -1;
        if (nextIdx === activeIndex) return;

        current = nextIdx;
        counter.textContent = `${current + 1} / ${total}`;
        if (notesPanel.hidden === false) renderNotes();
        if (location.hash !== `#${current + 1}`) {
            history.replaceState(null, '', `#${current + 1}`);
        }
        if (!silent) onAdvance?.();

        const target = nodes[nextIdx];
        nodes.forEach((el) => {
            const isTarget = el === target;
            el.classList.toggle('active', isTarget);
            el.classList.toggle('visible', isTarget);
        });
        target.scrollTop = 0;

        // 顺序很重要：先重播进场动画（线和节点同时起跑），再设分步、再给包上闹钟。
        // 这样第 1 步的线在 replay 里从头画，包在 setStep 里按"线画完"的时间出发，两者对齐。
        replayAnims(target);
        step = 0; // 新页面：分步从"什么都没显示"开始，setStep(…,1) 才知道第 1 步是刚出现的
        setStep(target, maxStep(target) > 0 ? 1 : 0);

        // 不在分步里的包：同样按 --d + 0.6s 出发
        target.querySelectorAll<SVGAnimateMotionElement>('svg animateMotion').forEach((a) => {
            if (a.closest('.step-show, .step-only')) return;
            const packet = a.parentElement as HTMLElement;
            const d = parseFloat(getComputedStyle(packet).getPropertyValue('--d')) || 0;
            const begin = d + 0.6;
            try {
                a.beginElementAt(begin);
            } catch {
                a.setAttribute('begin', `${begin}s`);
            }
        });

        syncChrome();
    };

    // 页内有分步（.step-show）的页面：按 → 先推进步骤，推完才翻页；← 同理回退
    const hasNextStep = () => step < maxStep(nodes[current]);
    const hasPrevStep = () => step > 1;
    const next = () => {
        if (overviewOn) return;
        if (hasNextStep()) { setStep(nodes[current], step + 1); return; }
        go(current + 1);
    };
    const prev = () => {
        if (overviewOn) return;
        if (hasPrevStep()) { setStep(nodes[current], step - 1); return; }
        // 回到上一页时，上一页的分步默认全部展开（否则讲述时倒回去会"少一半"）
        const target = nodes[current - 1];
        if (target) {
            go(current - 1);
            setStep(target, maxStep(target));
        }
    };

    // --- 翻页控件：鼠标动了才出现，停下 2.5s 淡出 ---
    let hideTimer = 0;
    const showControls = () => {
        controls.classList.add('is-visible');
        clearTimeout(hideTimer);
        hideTimer = setTimeout(() => controls.classList.remove('is-visible'), 2500);
    };
    window.addEventListener('mousemove', showControls);
    window.addEventListener('touchstart', showControls, { passive: true });
    window.addEventListener('keydown', showControls);

    // --- 讲稿 ---
    const renderNotes = () => {
        const slide = slides[current];
        notesTitle.textContent = `${current + 1}. ${slide.title || ''}`;
        notesBody.innerHTML = slide.notes || '<p class="notes-empty">（这一页没有备注）</p>';
        notesBody.scrollTop = 0;
    };
    const toggleNotes = (force?: boolean) => {
        const show = typeof force === 'boolean' ? force : notesPanel.hidden;
        notesPanel.hidden = !show;
        btnNotes.setAttribute('aria-pressed', String(show));
        if (show) renderNotes();
    };

    // --- 总览 ---
    const toggleOverview = (force?: boolean) => {
        const show = typeof force === 'boolean' ? force : !overviewOn;
        overviewOn = show;
        stage.classList.toggle('overview', show);
        document.querySelector<HTMLElement>('.deck-topbar')!.hidden = show;
        document.querySelector<HTMLElement>('.deck-progress')!.hidden = show;
        if (show) {
            const cols = Math.ceil(Math.sqrt(nodes.length * (16 / 9)));
            const rows = Math.ceil(nodes.length / cols);
            const availW = window.innerWidth * 0.92 - (cols - 1) * 18;
            const availH = window.innerHeight * 0.9 - (rows - 1) * 18;
            const zoom = Math.min(availW / cols / STAGE_W, availH / rows / STAGE_H);
            stage.style.setProperty('--ov-cols', String(cols));
            stage.style.setProperty('--ov-zoom', String(zoom));
            stage.style.transform = 'none';
        } else {
            fit();
        }
    };
    stage.addEventListener('click', (e: MouseEvent) => {
        if (!overviewOn) return;
        const hit = (e.target as HTMLElement).closest('.slide');
        if (!hit) return;
        go(Number((hit as HTMLElement).dataset.index) - 1);
        toggleOverview(false);
    });

    // --- 键盘 ---
    window.addEventListener('keydown', (e) => {
        if ((e.target as HTMLElement).closest('input, textarea, [contenteditable]')) return;
        switch (e.key) {
            case 'ArrowRight': case 'ArrowDown': case ' ': case 'PageDown':
                if (overviewOn) return;
                e.preventDefault(); next(); break;
            case 'ArrowLeft': case 'ArrowUp': case 'PageUp':
                if (overviewOn) return;
                e.preventDefault(); prev(); break;
            case 'Home':
                if (overviewOn) return;
                go(0); break;
            case 'End':
                if (overviewOn) return;
                go(nodes.length - 1); break;
            case 'n': case 'N': toggleNotes(); break;
            case 'o': case 'O': toggleOverview(); break;
            case 'f': case 'F':
                if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
                else document.exitFullscreen?.();
                break;
            case '?':
                helpOverlay.hidden = !helpOverlay.hidden; break;
            case 'Escape':
                if (!helpOverlay.hidden) helpOverlay.hidden = true;
                else if (!notesPanel.hidden) toggleNotes(false);
                else if (overviewOn) toggleOverview(false);
                break;
            default: break;
        }
    });

    // --- 触屏滑动 ---
    let touchX: number | null = null;
    let touchY: number | null = null;
    viewport.addEventListener('touchstart', (e) => {
        touchX = e.changedTouches[0].clientX;
        touchY = e.changedTouches[0].clientY;
    }, { passive: true });
    viewport.addEventListener('touchend', (e) => {
        if (touchX === null || touchY === null) return;
        const dx = e.changedTouches[0].clientX - touchX;
        const dy = e.changedTouches[0].clientY - touchY;
        if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) {
            if (dx < 0) next(); else prev();
        }
        touchX = touchY = null;
    }, { passive: true });

    // --- 滚轮（节流，避免一次滚动翻多页） ---
    let wheelLock = false;
    viewport.addEventListener('wheel', (e) => {
        if (overviewOn) return;
        e.preventDefault();
        if (wheelLock) return;
        wheelLock = true;
        setTimeout(() => { wheelLock = false; }, 420);
        if (e.deltaY > 0) next(); else prev();
    }, { passive: false });

    // --- 外部按钮 ---
    requiredEl<HTMLButtonElement>('btnPrev').addEventListener('click', prev);
    requiredEl<HTMLButtonElement>('btnNext').addEventListener('click', next);
    btnNotes.addEventListener('click', () => toggleNotes());
    requiredEl<HTMLButtonElement>('notesClose').addEventListener('click', () => toggleNotes(false));
    requiredEl<HTMLButtonElement>('btnHelp').addEventListener('click', () => {
        helpOverlay.hidden = !helpOverlay.hidden;
    });
    helpOverlay.addEventListener('click', (e) => {
        if (e.target === helpOverlay) helpOverlay.hidden = true;
    });

    // --- 初始页（支持 #12 深链接） ---
    const fromHash = Number(location.hash.replace('#', ''));
    go(Number.isFinite(fromHash) && fromHash >= 1 ? fromHash - 1 : 0, { silent: true });
    syncChrome();

    // --- 供幻灯片内的演示脚本使用 ---
    return {
        go,
        next,
        prev,
        get index() { return current; },
        get total() { return nodes.length; },
        onAdvance(fn) { onAdvance = fn; },
        el: (i) => nodes[i],
        get notesSnapshot() {
            return slides.map((s, i) => ({ page: i + 1, title: s.title || '', notes: s.notes || '' }));
        },
    };
}
