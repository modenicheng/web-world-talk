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

export function transitionStep(body: HTMLElement | null, parts: HTMLElement[], show: () => void, backwards: boolean): void {
    if (!body || !motionPreference.matches) { show(); return; }
    const frames = parts.filter((part) => body.contains(part) && !part.closest('.race-summary, [data-step-still]'));
    const visible = (el: Element) => !el.closest('[hidden]');
    const old = new Map(frames.filter(visible).map((frame) => [frame, units(frame)]));
    const values = Array.from(body.querySelectorAll<HTMLOutputElement>('[data-step-values]')).map((el) => [el, el.value] as const);
    show();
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
            enter(output, backwards, true);
        }
    }
}
