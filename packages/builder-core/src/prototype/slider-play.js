// A slider in Play: a drag on its rail (or its thumb) sets the value, the arrow keys, Page Up and Down, Home and End step it, in whole `step`s between `min` and `max`; with Range a
// drag moves the thumb that is nearer, and Shift moves the first thumb from the keyboard. The root says the scale and the values (dom-tree.js `data-slider-*`) and the classes of the
// four layers; the widths are the same share of the rail less the thumbs that the canvas and the export write (ratio.js). Element-like objects only.
import { ratioPx } from '../behavior-engine/ratio.js';

/** The value the scale gives for a share from 0 to 1: snapped to whole steps from `min`, within `min` and `max`. */
export function sliderSnap(share, { min, max, step }) {
    const s = Number(step) > 0 ? Number(step) : 1;
    const raw = min + Math.min(1, Math.max(0, share)) * (max - min);
    const snapped = min + Math.round((raw - min) / s) * s;
    // A step that does not divide the span leaves the last whole step short of max: the end of the scale is still reachable.
    return Math.round(Math.min(max, Math.max(min, snapped)) * 1e6) / 1e6;
}

/**
 * The value under a pointer: the share is the pointer's place along the room the thumbs leave, counted from the first thumb's centre (the second thumb of a range has the first one
 * to its left, so its centre is a thumb further).
 * @param {{ x: number, left: number, width: number, thumb: number, range: boolean, second: boolean, min: number, max: number, step: number }} spec
 */
export function sliderValueAt({ x, left, width, thumb, range, second, min, max, step }) {
    const room = Math.max(1, width - thumb * (range ? 2 : 1));
    const centre = x - left - thumb * (second ? 1.5 : 0.5);
    return sliderSnap(centre / room, { min, max, step });
}

const read = root => ({
    min: Number(root.getAttribute('data-slider-min')), max: Number(root.getAttribute('data-slider-max')), step: Number(root.getAttribute('data-slider-step')) || 1,
    value: Number(root.getAttribute('data-slider-value')), start: Number(root.getAttribute('data-slider-start')), range: root.hasAttribute('data-slider-range'),
});
const part = (root, name) => root.querySelector(`.${String(root.getAttribute('data-slider-parts') ?? '').split(',')[name]}`);

/** Draws the values: the lead's and the fill's width as the share of the rail less the thumbs. */
function render(root) {
    const s = read(root), thumb = part(root, 3), lead = part(root, 0), fill = part(root, 2);
    if (!thumb) return;
    // The widths are written in the layers' own px (layout px): the stage may be scaled (a fit mode is a CSS scale), and client px would be the scaled size, so the fill came out too
    // short or too long and the thumb fell behind the pointer. The pointer maths (sliderValueAt) stays in client px, where both sides are scaled alike.
    const total = root.offsetWidth ?? root.getBoundingClientRect().width, reserve = (thumb.offsetWidth ?? thumb.getBoundingClientRect().width) * (s.range ? 2 : 1);
    if (fill) fill.style.width = `${ratioPx({ from: s.range ? s.start : s.min, to: s.value, min: s.min, max: s.max, total, reserve })}px`;
    if (lead && s.range) lead.style.width = `${ratioPx({ from: s.min, to: s.start, min: s.min, max: s.max, total, reserve })}px`;
    root.setAttribute('aria-valuenow', String(s.value));
}

/** Sets the end value (or the start of a range), keeping the start at or under the end. */
function set(root, name, value) {
    const s = read(root);
    const next = name === 'start' ? Math.min(value, s.value) : Math.max(value, s.range ? s.start : s.min);
    root.setAttribute(name === 'start' ? 'data-slider-start' : 'data-slider-value', String(next));
    render(root);
}

/**
 * A press on a slider's rail: starts a drag that sets the value as the pointer moves. A range takes the thumb nearer the pointer. Returns the drag, or null when the press is not on
 * a slider or the slider is disabled.
 * @param {any} target the pressed element
 * @param {number} clientX
 * @returns {{ move(x: number): void } | null}
 */
export function startSliderDrag(target, clientX) {
    const root = target.closest?.('[data-slider]');
    if (!root || root.hasAttribute('aria-disabled')) return null;
    const s = read(root), rect = () => root.getBoundingClientRect(), thumbW = () => part(root, 3)?.getBoundingClientRect().width ?? 0;
    // The thumb the press moves: the nearer one of a range, by the centres of the two thumbs; a single slider has the one.
    let second = false;
    if (s.range) {
        const a = part(root, 1)?.getBoundingClientRect(), b = part(root, 3)?.getBoundingClientRect();
        if (a && b) second = Math.abs(clientX - (b.left + b.width / 2)) <= Math.abs(clientX - (a.left + a.width / 2));
    }
    const move = x => set(root, !s.range || second ? 'value' : 'start', sliderValueAt({ x, left: rect().left, width: rect().width, thumb: thumbW(), range: s.range, second, min: s.min, max: s.max, step: s.step }));
    move(clientX);
    return { move };
}

/**
 * A key on a focused slider: arrows step, Page Up and Down step ten times as far, Home and End go to the ends; Shift moves a range's first thumb. Returns whether the key was taken.
 * @param {any} root the focused element
 * @param {string} key
 * @param {boolean} [shift]
 */
export function sliderKey(root, key, shift = false) {
    if (!root?.hasAttribute?.('data-slider') || root.hasAttribute('aria-disabled')) return false;
    const s = read(root), first = s.range && shift, now = first ? s.start : s.value;
    const to = { ArrowRight: now + s.step, ArrowUp: now + s.step, ArrowLeft: now - s.step, ArrowDown: now - s.step, PageUp: now + 10 * s.step, PageDown: now - 10 * s.step, Home: s.min, End: s.max }[key];
    if (to === undefined) return false;
    set(root, first ? 'start' : 'value', sliderSnap((to - s.min) / (s.max - s.min), s));
    return true;
}
