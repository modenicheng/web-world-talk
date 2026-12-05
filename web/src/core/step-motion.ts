// Keep unchanged content still. Match the visual pieces in adjacent frames before revealing the next one.
const visualUnit = '.tile, .metric, .caption, .mini-heading, .takeaway, .browser-preview, .film-segment, .media-diagram, .distribution-availability, .distribution-demand, .distribution-peer';
export const motionPreference = window.matchMedia('(prefers-reduced-motion: no-preference)');
const easing = 'cubic-bezier(.22, .7, .25, 1)';

function units(frame: HTMLElement): Element[] {
    return Array.from(frame.querySelectorAll(visualUnit)).filter((el) =>
        !el.closest('[hidden], [data-step-still]') && !el.parentElement?.closest(visualUnit));
}

function enter(element: Element, backwards: boolean, replace: boolean): void {
    // A replacement moves just far enough to show where to look, without shifting the layout.
    const text = element.matches('p, h2, h3, output, .mini-heading, [data-step-text]') || (element.childElementCount === 0 && element.textContent?.trim());
    const axis = text ? 'X' : 'Y';
    element.animate([
        { opacity: replace ? .35 : .2, transform: `translate${axis}(${text || backwards ? -8 : 8}px)` },
        { opacity: 1, transform: `translate${axis}(0)` },
    ], { duration: 270, easing });
}

export function animatePollCount(output: HTMLOutputElement): void {
    if (!motionPreference.matches) return;
    output.getAnimations().forEach(animation => animation.cancel());
    output.animate([
        { color: 'var(--client)', transform: 'scale(1)', easing },
        { color: 'var(--client)', transform: 'scale(1.2)', offset: .25, easing },
        { color: 'var(--ink)', transform: 'scale(1)' },
    ], { duration: 420 });
}

function distributionPeers(body: HTMLElement) {
    return new Map(Array.from(body.querySelectorAll<SVGElement>('[data-distribution-peer]:not([hidden] *)'), peer => [peer.dataset.distributionPeer, peer]));
}

function animateDistribution(before: ReturnType<typeof distributionPeers>, after: ReturnType<typeof distributionPeers>) {
    for (const [key, peer] of after) {
        const previous = before.get(key);
        if (!previous) continue;
        for (const target of [peer, ...peer.children]) target.getAnimations().forEach(animation => animation.cancel());
        const load = peer.querySelector('.distribution-load');
        const previousLoad = previous.querySelector('.distribution-load');
        if (load && (previousLoad?.getAttribute('width') ?? '0') !== load.getAttribute('width')) {
            load.animate([{ width: `${previousLoad?.getAttribute('width') ?? 0}px` }, { width: `${load.getAttribute('width')}px` }], { duration: 380, easing });
        }
        if (previous.dataset.online === 'true' && peer.dataset.online === 'false') {
            peer.animate([0, -5, 5, -3, 2, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 260 });
            peer.querySelector('.distribution-down')?.animate([
                { strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDasharray: '1 1', strokeDashoffset: 0 },
            ], { duration: 190, delay: 90, easing, fill: 'backwards' });
        }
    }
}

export function transitionStep(body: HTMLElement | null, parts: HTMLElement[], show: () => void, backwards: boolean): void {
    if (!body || !motionPreference.matches) { show(); return; }
    const frames = parts.filter((part) => body.contains(part) && !part.closest('.race-summary, [data-step-still]'));
    const visible = (el: Element) => !el.closest('[hidden]');
    const old = new Map(frames.filter(visible).map((frame) => [frame, units(frame)]));
    const values = Array.from(body.querySelectorAll<HTMLOutputElement>('[data-step-values]')).map((el) => [el, el.value] as const);
    const peers = distributionPeers(body);
    show();
    if (peers.size) animateDistribution(peers, distributionPeers(body));
    const revealed = frames.filter((frame) => !old.has(frame) && visible(frame));
    const removed = [...old.keys()].filter((frame) => !visible(frame));
    for (const frame of revealed) {
        if (revealed.some((other) => other !== frame && other.contains(frame))) continue;
        if (!frame.matches('.step-only')) { enter(frame, backwards, false); continue; }
        const prior = removed.find((other) => other.parentElement === frame.parentElement && other.matches('.step-only'));
        const nextUnits = units(frame);
        const oldUnits = prior ? old.get(prior)! : [];
        if (!prior || !nextUnits.length || !oldUnits.length) {
            if (prior?.innerHTML !== frame.innerHTML) enter(frame.childElementCount === 1 && frame.firstElementChild?.matches('p, h2, h3') ? frame.firstElementChild : frame, backwards, Boolean(prior));
            continue;
        }
        nextUnits.forEach((el, i) => {
            if (el.outerHTML !== oldUnits[i]?.outerHTML) enter(el, backwards, Boolean(oldUnits[i]));
        });
    }
    for (const [output, value] of values) {
        if (visible(output) && output.value !== value && !revealed.some((frame) => frame.contains(output))) {
            if (output.closest('.poll-bars')) animatePollCount(output);
            else enter(output, backwards, true);
        }
    }
}
