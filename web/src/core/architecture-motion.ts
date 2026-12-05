import { motionPreference } from './step-motion.js';

const easing = 'cubic-bezier(.22, .7, .25, 1)';
const resizeDuration = 280;

const elements = (figure: HTMLElement | null, selector: string) =>
    Array.from(figure?.querySelectorAll<SVGElement>(selector) ?? []);
const diagramNodes = (figure: HTMLElement | null) =>
    new Map(elements(figure, '[data-node]').map((el) => [el.dataset.node, el]));
const coordinates = (node: SVGElement) =>
    (node.getAttribute('transform')?.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);

export const visibleArchitecture = (page: HTMLElement) =>
    page.querySelector<HTMLElement>('.architecture:not([hidden], [hidden] *)');

export function animateArchitecture(before: HTMLElement | null, after: HTMLElement | null): void {
    if (!after || before === after) return;
    // On quick reversals, don't let an earlier animation leak into the newly visible frame.
    before?.getAnimations({ subtree: true }).forEach((animation) => animation.cancel());
    after.getAnimations({ subtree: true }).forEach((animation) => animation.cancel());
    if (!motionPreference.matches || (!before && !after.hasAttribute('data-trace-on-enter'))) return;

    const oldLabels = new Map(elements(before, '.arch-layer').map((el) => [el.textContent, el]));
    for (const label of elements(after, '.arch-layer')) {
        const prior = oldLabels.get(label.textContent);
        if (!prior) {
            if (before) label.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, easing });
            continue;
        }
        const delta = (attr: string) => Number(prior.getAttribute(attr)) - Number(label.getAttribute(attr));
        const dx = delta('x');
        const dy = delta('y');
        if (dx || dy) label.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }], { duration: 320, easing });
    }
    const heading = after.querySelector('figcaption strong');
    if (before && heading && heading.textContent !== before.querySelector('figcaption strong')?.textContent) {
        heading.animate([{ opacity: .4, transform: 'translateX(-7px)' }, { opacity: 1, transform: 'translateX(0)' }], { duration: 250, easing });
    }
    const oldNodes = diagramNodes(before);
    const previousEdges = new Map(elements(before, '[data-edge]').map((el) => [el.dataset.edge, el]));
    let moving = false;
    const entering: SVGElement[] = [];
    for (const [id, node] of diagramNodes(after)) {
        const prior = oldNodes.get(id);
        if (prior) {
            const [x, y] = coordinates(node);
            const [oldX, oldY] = coordinates(prior);
            if (x !== oldX || y !== oldY) {
                moving = true;
                node.animate([{ transform: `translate(${oldX}px, ${oldY}px)` }, { transform: `translate(${x}px, ${y}px)` }], { duration: 320, easing });
            }
            const oldBox = prior.querySelector('rect')!;
            const newBox = node.querySelector('rect')!;
            if (['width', 'height'].some((attr) => oldBox.getAttribute(attr) !== newBox.getAttribute(attr))) {
                const geometry = (box: SVGRectElement) => Object.fromEntries(['x', 'y', 'width', 'height'].map((attr) => [attr, `${box.getAttribute(attr)}px`]));
                newBox.animate([geometry(oldBox), geometry(newBox)], { duration: resizeDuration, easing });
                const oldIcon = prior.querySelector('.outline-icon');
                const icon = node.querySelector('.outline-icon');
                if (oldIcon && icon) {
                    const dx = Number(oldIcon.getAttribute('x')) - Number(icon.getAttribute('x'));
                    if (dx) icon.animate([{ transform: `translateX(${dx}px)` }, { transform: 'translateX(0)' }], { duration: resizeDuration, easing });
                }
                const label = node.querySelector('text')!;
                const dy = Number(prior.querySelector('text')!.getAttribute('y')) - Number(label.getAttribute('y'));
                if (dy) label.animate([{ transform: `translateY(${dy}px)` }, { transform: 'translateY(0)' }], { duration: resizeDuration, easing });
            } else if (node.querySelector('.arch-fault-label')?.textContent !== prior.querySelector('.arch-fault-label')?.textContent ||
                (node.classList.contains('is-focus') && !prior.classList.contains('is-focus'))) {
                newBox.animate([{ fill: 'var(--paper)' }, { fill: 'var(--tint)' }], { duration: 270, easing });
            }
            const faultLabel = node.querySelector('.arch-fault-label');
            if (faultLabel && faultLabel.textContent !== prior.querySelector('.arch-fault-label')?.textContent) {
                faultLabel.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 120, easing, fill: 'backwards' });
            }
        } else if (before) {
            entering.push(node);
        }
    }
    const settleDelay = moving ? 220 : 0;
    for (const node of entering) {
        node.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 210, delay: settleDelay, easing, fill: 'backwards' });
    }
    for (const edge of elements(after, '[data-edge]')) {
        const old = previousEdges.get(edge.dataset.edge);
        const line = edge.querySelector<SVGPathElement>('.arch-line');
        if (!line || (!before && !edge.classList.contains('is-focus'))) continue;
        const oldLine = old?.querySelector('.arch-line');
        const rerouted = !!oldLine && oldLine.getAttribute('d') !== line.getAttribute('d');
        const stateChanged = !!old && ['is-blocked', 'is-dashed'].some((state) => edge.classList.contains(state) !== old.classList.contains(state));
        const pathValue = (path: Element) => `path('${path.getAttribute('d')}')`;
        if (rerouted && old && oldLine && !stateChanged &&
            oldLine.getAttribute('d')?.replace(/[^MLQ]/g, '') === line.getAttribute('d')?.replace(/[^MLQ]/g, '') && CSS.supports('d', pathValue(line))) {
            line.animate([{ d: pathValue(oldLine) }, { d: pathValue(line) }], { duration: 320, easing });
            const tip = edge.lastElementChild!;
            tip.animate([{ d: pathValue(old.lastElementChild!) }, { d: pathValue(tip) }], { duration: 320, easing });
            continue;
        }
        if (old && !rerouted && !stateChanged && !(edge.classList.contains('is-focus') && !old.classList.contains('is-focus'))) continue;
        const delay = moving && (!old || rerouted) ? 250 : 0;
        if (!line.hasAttribute('pathLength')) {
            edge.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, delay, easing, fill: 'backwards' });
        } else {
            line.animate([{ strokeDasharray: '1 1', strokeDashoffset: '1' }, { strokeDasharray: '1 1', strokeDashoffset: '0' }],
                { duration: 320, delay, easing, fill: 'backwards' });
            edge.lastElementChild?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 100, delay: delay + 240, easing, fill: 'backwards' });
        }
    }
}
