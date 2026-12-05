import { mountResults, resultsMarkup } from '../../poll/frontend/src/results';

export function mountSlidePoll(): void {
    if (!/^\/slides\/(?:index\.html)?$/.test(location.pathname)) return;
    const opening = document.querySelector<HTMLElement>('[data-opening-poll]');
    if (opening) {
        const manual = opening.querySelector<HTMLElement>('[data-manual-poll]');
        if (manual) manual.hidden = true;
        opening.innerHTML = resultsMarkup('slide');
        if (manual) opening.append(manual);
        mountResults(opening.querySelector<HTMLElement>('[data-poll-results]')!, () => {
            if (manual) manual.hidden = false;
        });
    }
    const entry = document.querySelector<HTMLElement>('[data-question-entry]');
    if (entry) {
        const link = document.createElement('a');
        const qr = document.createElement('img');
        link.href = '/vote/#question';
        qr.alt = '匿名提问二维码';
        qr.addEventListener('load', () => {
            link.append(qr, document.createElement('br'), '扫码提问');
            entry.prepend(link);
        });
        qr.src = '/api/poll/qr.svg?entry=questions';
    }
}
