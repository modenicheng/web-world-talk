const states = { waiting: '尚未开始', open: '投票进行中', closed: '投票已结束' };

type Snapshot = {
    state: keyof typeof states;
    total: number;
    options: { label: string; count: number }[];
};

function pollOrigin(): string | undefined {
    try {
        const url = new URL(import.meta.env.VITE_POLL_ORIGIN ?? '');
        const httpAllowed = location.protocol === 'http:' && url.protocol === 'http:';
        if ((url.protocol === 'https:' || httpAllowed) && url.href === `${url.origin}/`) return url.origin;
    } catch { /* 未配置时只显示手动计票。 */ }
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

function mountOpening(opening: HTMLElement, origin: string): void {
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
            timer = setTimeout(retry, 7500);
            const snapshot = JSON.parse(event.data) as Snapshot;
            if (event.data !== previous) {
                total.textContent = `${snapshot.total} 票`;
                total.hidden = false;
                bars.replaceChildren(...snapshot.options.map(option => {
                    const row = document.createElement('li');
                    row.className = 'poll-bar';
                    row.innerHTML = '<span></span><span class="poll-track" aria-hidden="true"><i></i></span><output></output>';
                    row.firstElementChild!.textContent = option.label;
                    row.querySelector('i')!.style.setProperty('--count', `${snapshot.total ? option.count / snapshot.total * 100 : 0}%`);
                    row.querySelector('output')!.value = String(option.count);
                    return row;
                }));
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
    window.addEventListener('pagehide', event => { if (!event.persisted) disconnect(); });
    connect();
}

export function mountSlidePoll(): void {
    const origin = pollOrigin();
    if (!origin) return;
    const opening = document.querySelector<HTMLElement>('[data-opening-poll]');
    if (opening) mountOpening(opening, origin);
    document.querySelector('[data-question-entry]')?.prepend(qrLink(origin, true));
}
