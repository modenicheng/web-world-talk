import { pollApi, subscribeResults, type Snapshot } from './api';
import './results.css';

const states = { waiting: '尚未开始', open: '投票进行中', closed: '投票已结束' };

export function resultsMarkup(view: 'board' | 'phone' = 'board'): string {
  const title = view === 'board' ? '<h1 data-poll-title>你平时最常使用哪个浏览器？</h1>' : '';
  const entry = view === 'phone' ? '' : `<div class="lecture-poll-entry">
    <a href="/vote/" data-poll-link aria-label="打开投票页" hidden><img alt="投票二维码" data-poll-qr width="264" height="264"></a>
    <p data-poll-scan hidden>扫码投票</p>
  </div>`;
  return `<div class="lecture-poll lecture-poll--${view}" data-poll-results>${title}
    <div class="lecture-poll-grid">${entry}<div>
      <div class="lecture-poll-summary">
        <span data-poll-status role="status">正在连接…</span>
        <span data-poll-tally hidden><strong data-poll-total>0</strong> 票</span>
      </div>
      <ul class="lecture-poll-bars" aria-label="统计结果" data-poll-bars></ul>
    </div></div>
  </div>`;
}

export function mountResults(host: HTMLElement): void {
  const status = host.querySelector<HTMLElement>('[data-poll-status]')!;
  const title = host.querySelector<HTMLElement>('[data-poll-title]');
  const tally = host.querySelector<HTMLElement>('[data-poll-tally]')!;
  const total = host.querySelector<HTMLElement>('[data-poll-total]')!;
  const list = host.querySelector<HTMLUListElement>('[data-poll-bars]')!;
  const link = host.querySelector<HTMLAnchorElement>('[data-poll-link]');
  const qr = host.querySelector<HTMLImageElement>('[data-poll-qr]');
  const scan = host.querySelector<HTMLElement>('[data-poll-scan]');
  const rows = new Map<string, { label: HTMLElement; fill: HTMLElement; count: HTMLElement }>();

  function setStatus(text: string, tone = '') {
    if (status.textContent !== text) status.textContent = text;
    status.dataset.tone = tone;
  }

  function render(snapshot: Snapshot) {
    if (title) title.textContent = snapshot.question;
    tally.hidden = false;
    total.textContent = String(snapshot.total);
    if (rows.size !== snapshot.options.length || snapshot.options.some(option => !rows.has(option.id))) {
      list.replaceChildren();
      rows.clear();
      for (const option of snapshot.options) {
        const row = document.createElement('li');
        row.innerHTML = '<span></span><span class="lecture-poll-track" aria-hidden="true"><i></i></span><span></span>';
        const [label, track, count] = Array.from(row.children) as HTMLElement[];
        rows.set(option.id, { label, fill: track.querySelector('i')!, count });
        list.append(row);
      }
    }
    for (const option of snapshot.options) {
      const row = rows.get(option.id)!;
      row.label.textContent = option.label;
      row.fill.style.inlineSize = `${snapshot.total ? option.count / snapshot.total * 100 : 0}%`;
      row.count.textContent = String(option.count);
    }
    if (qr && !qr.hasAttribute('src')) qr.src = `${pollApi}/qr.svg`;
    setStatus(states[snapshot.state], snapshot.state);
  }

  function stale() {
    setStatus(tally.hidden ? '暂时连不上投票服务' : '统计暂未更新', 'error');
  }

  if (qr && link && scan) {
    qr.addEventListener('load', () => { link.hidden = scan.hidden = false; });
    qr.addEventListener('error', () => { qr.removeAttribute('src'); link.hidden = scan.hidden = true; });
  }
  subscribeResults(render, stale);
}
