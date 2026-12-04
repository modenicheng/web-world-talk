/* === 舞台、分步、翻页与讲稿 === */
import type { DeckApi, Slide } from './types.js';

const WIDTH = 1920;
const HEIGHT = 1080;
const stepSelector = '.step-only, .step-show, .step-range';

function requiredEl<T extends HTMLElement>(id: string): T {
    const el = document.getElementById(id);
    if (!el) throw new Error(`deck: missing #${id}`);
    return el as T;
}

export function mountDeck(slides: Slide[]): DeckApi {
    const stage = requiredEl<HTMLElement>('deckStage');
    const viewport = requiredEl('deckViewport');
    const controls = requiredEl('deckControls');
    const counter = requiredEl('ctlCounter');
    const notesPanel = requiredEl('notesPanel');
    const notesBody = requiredEl('notesBody');
    const notesTitle = requiredEl('notesTitle');
    const btnNotes = requiredEl('btnNotes');
    const helpOverlay = requiredEl('helpOverlay');
    const total = slides.length;
    const nodes = slides.map((slide, i) => {
        const el = document.createElement('section');
        el.className = 'slide';
        el.dataset.index = String(i + 1);
        el.inert = true;
        el.setAttribute('aria-label', `${i + 1}. ${slide.title}`);
        el.innerHTML = slide.html.replace(/\{\{page\}\}/g, String(i + 1).padStart(2, '0')).replace(/\{\{total\}\}/g, String(total));
        stage.appendChild(el);
        return el;
    });
    const frames = nodes.map((node) => Array.from(node.querySelectorAll<HTMLElement>(stepSelector)));
    const lastSteps = frames.map((parts) => Math.max(0, ...parts.map((p) => Number(p.dataset.until ?? p.dataset.when))));

    let current = -1;
    let step = 0;
    let overviewOn = false;
    let onAdvance: (() => void) | null = null;

    function showFrame(index: number, n: number) {
        const end = lastSteps[index];
        const page = nodes[index];
        page.dataset.step = String(n);
        page.querySelectorAll<HTMLInputElement>('[data-step-slider]').forEach((slider) => { slider.value = String(n); });
        page.querySelectorAll<HTMLOutputElement>('[data-step-values]').forEach((output) => {
            const value = output.dataset.stepValues?.split('|')[n];
            if (value !== undefined) output.value = value;
        });
        for (const part of frames[index]) {
            const start = Number(part.dataset.when);
            const until = Number(part.dataset.until ?? (part.classList.contains('step-only') ? start : end));
            part.hidden = n < start || n > until;
        }
        page.querySelectorAll<HTMLElement>('.step-counter').forEach((label) => { label.textContent = `${n + 1} / ${end + 1}`; });
        page.querySelectorAll<HTMLButtonElement>('[data-step-action]').forEach((button) => {
            // Keep the controls focusable: disabling Next on the last click would drop keyboard focus.
            const done = button.dataset.stepAction === 'next' ? n === end : n === 0;
            button.setAttribute('aria-disabled', String(done));
        });
    }
    nodes.forEach((_, index) => showFrame(index, 0));

    const setStep = (n: number) => {
        step = Math.max(0, Math.min(n, lastSteps[current]));
        showFrame(current, step);
    };
    const renderNotes = () => {
        const slide = slides[current];
        notesTitle.textContent = `P${String(current + 1).padStart(2, '0')} · ${slide.title}`;
        notesBody.innerHTML = slide.notes || '<p>（这一页没有备注）</p>';
        notesBody.scrollTop = 0;
    };
    const toggleNotes = (open = notesPanel.hidden) => {
        notesPanel.hidden = !open;
        btnNotes.setAttribute('aria-pressed', String(open));
        if (open) renderNotes();
    };
    const go = (index: number, { silent = false }: { silent?: boolean } = {}) => {
        if (!Number.isInteger(index)) return;
        const nextIndex = Math.max(0, Math.min(index, total - 1));
        if (nextIndex === current) return;
        current = nextIndex;
        nodes.forEach((el, i) => {
            const active = i === current;
            el.classList.toggle('active', active);
            el.classList.toggle('visible', active);
            el.inert = overviewOn || !active;
        });
        setStep(0);
        counter.textContent = `${current + 1} / ${total}`;
        if (!notesPanel.hidden) renderNotes();
        if (location.hash !== `#${current + 1}`) history.replaceState(null, '', `#${current + 1}`);
        if (!silent) onAdvance?.();
    };
    const next = () => {
        if (overviewOn) return;
        if (step < lastSteps[current]) setStep(step + 1);
        else go(current + 1);
    };
    const prev = () => {
        if (overviewOn) return;
        if (step > 0) setStep(step - 1);
        else if (current > 0) {
            go(current - 1);
            setStep(lastSteps[current]);
        }
    };

    /* The deck never reflows. Overview is a separate keyboard-accessible jump list. */
    const overview = requiredEl('deckOverview');
    const overviewPages = requiredEl('overviewPages');
    overviewPages.replaceChildren(...slides.map((slide, i) => {
        const button = document.createElement('button');
        button.type = 'button';
        const id = document.createElement('span');
        id.textContent = `P${String(i + 1).padStart(2, '0')} · ${slide.section ?? ''}`;
        const title = document.createElement('strong');
        title.textContent = slide.title;
        button.append(id, title);
        button.addEventListener('click', () => { go(i); toggleOverview(false); });
        return button;
    }));
    function toggleOverview(open = !overviewOn) {
        overviewOn = open;
        overview.hidden = !open;
        nodes.forEach((el, i) => { el.inert = open || i !== current; });
        if (open) (overviewPages.children[current] as HTMLElement | undefined)?.focus();
    }
    const fit = () => {
        const s = Math.min(window.innerWidth / WIDTH, window.innerHeight / HEIGHT);
        stage.style.transform = `translate(${(window.innerWidth - WIDTH * s) / 2}px, ${(window.innerHeight - HEIGHT * s) / 2}px) scale(${s})`;
    };
    fit();
    window.addEventListener('resize', fit);

    /* Input and presentation controls share the same step state. */
    stage.addEventListener('click', (event) => {
        const button = (event.target as Element).closest<HTMLButtonElement>('button[data-step-action]');
        if (!button || button.getAttribute('aria-disabled') === 'true') return;
        if (button.dataset.stepAction === 'reset') setStep(0);
        if (button.dataset.stepAction === 'prev') setStep(step - 1);
        if (button.dataset.stepAction === 'next') setStep(step + 1);
    });
    stage.addEventListener('input', (event) => {
        const input = event.target as HTMLInputElement;
        if (input.type === 'range' && input.hasAttribute('data-step-slider')) setStep(Number(input.value));
    });
    window.addEventListener('keydown', (event) => {
        const target = event.target as HTMLElement;
        const key = event.key;
        if (event.ctrlKey || event.altKey || event.metaKey) return;
        const typing = target.closest?.('input, textarea, select, [contenteditable]');
        if (typing && key !== 'Escape') return;
        if (key === ' ' && target.closest?.('button, a, summary')) return;
        if (key === 'Escape') {
            if (!helpOverlay.hidden) helpOverlay.hidden = true;
            else if (overviewOn) toggleOverview(false);
            else if (!notesPanel.hidden) toggleNotes(false);
            return;
        }
        switch (key.toLowerCase()) {
            case 'n': toggleNotes(); return;
            case 'o': toggleOverview(); return;
            case 'f': if (document.fullscreenElement) void document.exitFullscreen(); else void document.documentElement.requestFullscreen?.().catch(() => {}); return;
            case '?': helpOverlay.hidden = !helpOverlay.hidden; return;
        }
        if (overviewOn || !helpOverlay.hidden) return;
        switch (key) {
            case 'ArrowRight': case 'ArrowDown': case ' ': case 'PageDown': event.preventDefault(); next(); break;
            case 'ArrowLeft': case 'ArrowUp': case 'PageUp': event.preventDefault(); prev(); break;
            case 'Home': event.preventDefault(); go(0); break;
            case 'End': event.preventDefault(); go(total - 1); break;
        }
    });
    let touch: Touch | undefined;
    const interactive = (target: EventTarget | null) => (target as Element | null)?.closest?.('button, a, input, textarea, select, [contenteditable]');
    viewport.addEventListener('touchstart', (e) => { touch = interactive(e.target) ? undefined : e.changedTouches[0]; }, { passive: true });
    viewport.addEventListener('touchend', (e) => {
        if (!touch) return;
        const dx = e.changedTouches[0].clientX - touch.clientX;
        const dy = e.changedTouches[0].clientY - touch.clientY;
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) dx < 0 ? next() : prev();
        touch = undefined;
    }, { passive: true });
    let lastWheel = 0;
    viewport.addEventListener('wheel', (e) => {
        if (overviewOn || interactive(e.target) || e.ctrlKey || !e.deltaY) return;
        const now = Date.now();
        if (now - lastWheel > 420) e.deltaY > 0 ? next() : prev();
        lastWheel = now;
    }, { passive: true });

    let hideTimer = 0;
    const showControls = () => {
        controls.classList.add('is-visible');
        clearTimeout(hideTimer);
        hideTimer = window.setTimeout(() => controls.classList.remove('is-visible'), 2400);
    };
    window.addEventListener('pointermove', showControls);
    window.addEventListener('keydown', showControls);
    requiredEl('btnPrev').addEventListener('click', prev);
    requiredEl('btnNext').addEventListener('click', next);
    btnNotes.addEventListener('click', () => toggleNotes());
    requiredEl('notesClose').addEventListener('click', () => toggleNotes(false));
    requiredEl('btnHelp').addEventListener('click', () => { helpOverlay.hidden = !helpOverlay.hidden; });
    requiredEl('overviewClose').addEventListener('click', () => toggleOverview(false));
    helpOverlay.addEventListener('click', (e) => { if (e.target === helpOverlay) helpOverlay.hidden = true; });
    const fromHash = () => go(Number(location.hash.slice(1)) - 1, { silent: true });
    const requested = Number(location.hash.slice(1));
    go(Number.isInteger(requested) && requested > 0 ? requested - 1 : 0, { silent: true });
    window.addEventListener('hashchange', fromHash);
    window.addEventListener('beforeprint', () => nodes.forEach((_, i) => showFrame(i, lastSteps[i])));
    window.addEventListener('afterprint', () => nodes.forEach((_, i) => showFrame(i, i === current ? step : 0)));

    return {
        go, next, prev,
        get index() { return current; },
        get total() { return total; },
        onAdvance(fn) { onAdvance = fn; },
        el: (i) => nodes[i],
        get notesSnapshot() { return slides.map((s, i) => ({ page: i + 1, title: s.title, notes: s.notes || '' })); },
    };
}