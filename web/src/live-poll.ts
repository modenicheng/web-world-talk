import { animatePollCount } from './core/step-motion.js';

const states = { waiting: '尚未开始', open: '投票进行中', closed: '投票已结束' };

type Snapshot = {
    state: keyof typeof states;
    total: number;
    options: { id: string; label: string; count: number }[];
};

const originKey = 'slide-poll-origin';

function pollOrigin(value: string): string | undefined {
    if (!/^https?:\/\/[^/?#\\@\s]+\/?$/i.test(value)) return;
    try {
        const url = new URL(value);
        if (url.protocol === 'https:' || location.protocol === 'http:') return url.origin;
    } catch { /* 地址无效。 */ }
}

function qrLink(origin: string, forQuestions = false): HTMLAnchorElement {
    const label = forQuestions ? '扫码提问' : '扫码投票';
    const link = document.createElement('a');
    const image = document.createElement('img');
    link.href = `${origin}/vote/${forQuestions ? '#question' : ''}`;
    link.className = 'poll-qr';
    image.alt = '';
    image.hidden = true;
    image.addEventListener('load', () => { image.hidden = false; });
    image.src = `${origin}/api/poll/qr.svg${forQuestions ? '?entry=questions' : ''}`;
    link.append(image, label);
    return link;
}

function createPollRow(id: string) {
    const row = document.createElement('li');
    row.className = 'poll-bar';
    row.innerHTML = '<span></span><span class="poll-track" aria-hidden="true"><i></i></span><output></output>';
    return { id, row, label: row.querySelector('span')!, fill: row.querySelector('i')!, count: row.querySelector('output')! };
}

function mountOpening(opening: HTMLElement, origin: string): () => void {
    const manual = opening.querySelector<HTMLElement>('[data-manual-poll]')!;
    const live = document.createElement('div');
    live.className = 'poll-live';
    live.innerHTML = `<div class="poll-live-entry">
        <a data-backup>备用大屏</a>
      </div><div class="poll-panel">
        <p class="poll-live-status"><span role="status">正在连接…</span><span data-total hidden></span></p>
        <ul class="poll-bars" aria-label="投票结果"></ul>
        <button class="live-link" type="button" hidden>手动计票</button>
      </div>`;
    live.querySelector('.poll-live-entry')!.prepend(qrLink(origin));
    const backup = live.querySelector<HTMLAnchorElement>('[data-backup]')!;
    backup.href = `${origin}/board/`;
    backup.target = '_blank';
    backup.rel = 'noopener';
    const status = live.querySelector<HTMLElement>('[role="status"]')!;
    const total = live.querySelector<HTMLElement>('[data-total]')!;
    const bars = live.querySelector('ul')!;
    const toggle = live.querySelector('button')!;
    manual.hidden = true;
    opening.prepend(live);

    let stream: EventSource;
    let timer: ReturnType<typeof setTimeout>;
    let previous: string | undefined;
    let rows: ReturnType<typeof createPollRow>[] = [];

    function renderResults(snapshot: Snapshot) {
        const summary = `${snapshot.total} 票`;
        if (total.textContent !== summary) total.textContent = summary;
        total.hidden = false;
        if (rows.length !== snapshot.options.length || snapshot.options.some(({ id }, i) => rows[i].id !== id)) {
            rows = snapshot.options.map(({ id }) => createPollRow(id));
            bars.replaceChildren(...rows.map(({ row }) => row));
        }
        const visible = live.closest('.slide.active:not([inert])') && !live.hidden;
        snapshot.options.forEach((option, i) => {
            const { label, fill, count } = rows[i];
            if (label.textContent !== option.label) label.textContent = option.label;
            fill.style.setProperty('--count', `${snapshot.total ? option.count / snapshot.total * 100 : 0}%`);
            const value = String(option.count);
            const oldValue = count.value;
            if (oldValue === value) return;
            count.value = value;
            if (visible && oldValue !== '') animatePollCount(count);
        });
    }

    function connect() {
        stream = new EventSource(`${origin}/api/poll/events`);
        const retry = () => {
            clearTimeout(timer);
            stream.close();
            status.textContent = previous ? '统计暂未更新' : '暂时连不上投票服务';
            status.classList.add('fault-text');
            toggle.hidden = false;
            timer = setTimeout(connect, 2000);
        };
        timer = setTimeout(retry, 4500);
        stream.onerror = retry;
        stream.onmessage = (event: MessageEvent<string>) => {
            clearTimeout(timer);
            const snapshot = JSON.parse(event.data) as Snapshot;
            if (event.data !== previous) {
                renderResults(snapshot);
                previous = event.data;
            }
            if (status.textContent !== states[snapshot.state]) status.textContent = states[snapshot.state];
            status.classList.remove('fault-text');
            toggle.hidden = true;
        };
    }

    function disconnect() {
        clearTimeout(timer);
        stream.close();
    }
    toggle.addEventListener('click', () => { disconnect(); live.hidden = true; manual.hidden = false; });
    connect();
    return () => {
        disconnect();
        live.remove();
        manual.hidden = false;
    };
}

export function mountSlidePoll(): void {
    const dialog = document.querySelector<HTMLDialogElement>('#pollSettings')!;
    const form = dialog.querySelector('form')!;
    const input = form.querySelector('input')!;
    const opening = document.querySelector<HTMLElement>('[data-opening-poll]');
    const questions = document.querySelector('[data-question-entry]');
    const fallback = location.hostname ? pollOrigin(`${location.protocol}//${location.hostname}:4173`) : undefined;
    let origin = fallback;
    try {
        origin = pollOrigin(localStorage.getItem(originKey) ?? '') ?? fallback;
    } catch { /* 禁用本地存储时使用默认地址。 */ }

    let unmountOpening: (() => void) | undefined;
    let questionLink: HTMLAnchorElement | undefined;
    function render() {
        unmountOpening?.();
        questionLink?.remove();
        unmountOpening = opening && origin ? mountOpening(opening, origin) : undefined;
        questionLink = questions && origin ? qrLink(origin, true) : undefined;
        if (questionLink) questions?.prepend(questionLink);
        input.value = origin ?? '';
    }

    input.placeholder = fallback ?? '';
    form.querySelector('button[type="button"]')!.addEventListener('click', () => dialog.close());
    input.addEventListener('input', () => input.setCustomValidity(''));
    dialog.addEventListener('close', () => {
        input.value = origin ?? '';
        input.setCustomValidity('');
    });
    form.addEventListener('submit', event => {
        event.preventDefault();
        const value = input.value.trim();
        const next = pollOrigin(value);
        if (value && !next) {
            const protocol = location.protocol === 'https:' ? 'https://' : 'http:// 或 https://';
            input.setCustomValidity(`请输入以 ${protocol} 开头的投票站地址，不含路径或参数。`);
            input.reportValidity();
            return;
        }
        origin = next ?? fallback;
        try {
            if (next) localStorage.setItem(originKey, next);
            else localStorage.removeItem(originKey);
        } catch { /* 禁用本地存储时仍可在当前页面切换。 */ }
        render();
        dialog.close();
    });
    window.addEventListener('pagehide', event => { if (!event.persisted) unmountOpening?.(); });
    render();
}
