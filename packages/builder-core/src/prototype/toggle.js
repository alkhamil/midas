// The step a click takes on a toggle control (pure). The state is what the root's attributes say now; the options are the template's `toggle` (see toggleOf).
// Play applies the result to the root's attributes; nothing here touches a DOM or a document.
import { exclusiveRivals } from '../behavior-engine/selection.js';

/**
 * @param {{ checked: boolean, indeterminate: boolean }} state the state before the click
 * @param {{ once: boolean, clears?: boolean }} options `once`: the click only turns the state on (a radio); `clears`: the template has a second state (indeterminate) that the click ends
 * @returns {{ checked: boolean, indeterminate: boolean }}
 */
export function nextToggle(state, { once, clears = false }) {
    return { checked: once ? true : !state.checked, indeterminate: clears ? false : state.indeterminate };
}

/** Sets each derived state the root lists in `data-derived` (`<attr>:<needed attrs>`, as dom-tree writes it) on when every needed attribute is there, else off. */
function deriveStates(node) {
    for (const rule of (node.getAttribute('data-derived') ?? '').split(';')) {
        if (!rule) continue;
        const [target, needs] = rule.split(':');
        if (needs.split(',').every(n => node.hasAttribute(n))) node.setAttribute(target, ''); else node.removeAttribute(target);
    }
}

/**
 * A click on a toggle control's root (Play): flips the state attributes the root carries, as `nextToggle` says, and brings the rest of the DOM in line with them:
 * aria-checked, and the alignment attribute and style of a root that moves its content (a Switch's handle). The glyphs need nothing: the stylesheet shows them from the state attributes. Nothing happens
 * while the root is disabled. The root says what to flip in data attributes (see dom-tree.js), so no template is read here.
 * @param {{ getAttribute(n: string): string | null, hasAttribute(n: string): boolean, setAttribute(n: string, v: string): void, removeAttribute(n: string): void, style: Record<string, string> }} root
 * @returns {boolean} whether the root is a toggle that took the click
 */
export function applyToggle(root) {
    const attr = root.getAttribute('data-toggle');
    if (!attr || root.hasAttribute('disabled') || root.getAttribute('aria-disabled') === 'true') return false;
    const clearsAttr = root.getAttribute('data-toggle-clears');
    const next = nextToggle({ checked: root.hasAttribute(attr), indeterminate: clearsAttr ? root.hasAttribute(clearsAttr) : false }, { once: root.hasAttribute('data-toggle-once'), clears: clearsAttr !== null });
    const write = (name, on) => (on ? root.setAttribute(name, '') : root.removeAttribute(name));
    const aria = `aria-${root.getAttribute('data-toggle-aria') ?? 'checked'}`;
    write(attr, next.checked);
    if (clearsAttr) write(clearsAttr, next.indeterminate);
    root.setAttribute(aria, next.indeterminate ? 'mixed' : String(next.checked));
    // An exclusive toggle (a tab in its box) turns the state off on its siblings in the same box when it turns on.
    if (next.checked && root.hasAttribute('data-toggle-exclusive')) {
        // The same rule as the canvas (selection.js): only the items of the same master (data-toggle-group) select among each other.
        const items = Array.from(root.parentElement?.children ?? [], node => ({ node, group: node.getAttribute('data-toggle-group'), on: node.hasAttribute(attr) }));
        for (const { node } of exclusiveRivals({ node: root, group: root.getAttribute('data-toggle-group') }, items)) {
            node.removeAttribute(attr);
            node.setAttribute(aria, 'false');
            deriveStates(node);
        }
    }
    deriveStates(root);
    const align = `${attr}-align`;
    if (root.hasAttribute(align)) {
        const side = next.checked ? 'end' : 'start';
        root.setAttribute(align, side);
        root.style.justifyContent = `flex-${side}`;
    }
    return true;
}

/**
 * A click on a toggle control's root in Play: flips the state like applyToggle, and glides each child the flip moved
 * (a Switch's handle) from its old spot to its new one. Justification cannot transition, so the travel is a FLIP
 * animation over the template's 0.2s ease-in-out; children that did not move (glyphs, icons) animate nothing.
 * Distances are in the element's own px (see the scale below). A child that also changes size at the click (the pressed handle, grown while held, returns to its size as the button is released) moves and resizes in
 * the same animation: its own width transition is suspended while the end layout is measured, so the child neither shrinks in place first nor
 * travels at the wrong size. The glide keeps the edge the alignment anchors (the far edge of a handle that ends at the end of the track).
 * Reduced motion skips the glide. Returns what applyToggle returns.
 * @param {{ getAttribute(n: string): string | null, hasAttribute(n: string): boolean, setAttribute(n: string, v: string): void, removeAttribute(n: string): void, style: Record<string, string>, children?: { style?: Record<string, string>, getBoundingClientRect?: () => { left: number, width?: number }, animate?: (frames: object[], opts: object) => void }[], ownerDocument?: { defaultView?: { matchMedia?: (query: string) => { matches: boolean } } | null } | null }} root
 * @returns {boolean} whether the root is a toggle that took the click
 */
export function flipToggle(root) {
    // Element.children is an HTMLCollection, which has no map: copy it into an array first.
    const kids = Array.from(root.children ?? []);
    // A slide (a Tabs' ink bar): the element that moved from the sibling the click turns off, read before the flip.
    const slideClass = root.getAttribute('data-toggle-slide'), toggleAttr = root.getAttribute('data-toggle');
    const glideFill = root.hasAttribute('data-toggle-glide-fill');
    const leaving = (slideClass || glideFill) && root.parentElement ? Array.from(root.parentElement.children ?? []).find(s => s !== root && s.hasAttribute?.(toggleAttr)) : undefined;
    // Play scales its stage (a fit mode is a CSS scale), so a client rect is in screen px while the animation is in the element's own px: divide by the scale,
    // read as the root's client width over its layout width.
    const rootRect = root.getBoundingClientRect?.();
    const k = rootRect?.width > 0 && root.offsetWidth > 0 ? rootRect.width / root.offsetWidth : 1;
    const rectOf = el => { const r = el.getBoundingClientRect?.(); return { left: (r?.left ?? 0) / k, width: (r?.width ?? 0) / k }; };
    const before = new Map(kids.map(el => [el, rectOf(el)]));
    const leavingEl = leaving?.querySelector?.(`.${slideClass}`);
    const slideFrom = leavingEl ? rectOf(leavingEl) : undefined;
    const fillFrom = glideFill && leaving ? boxIn(leaving, root.parentElement, k) : undefined;
    if (!applyToggle(root)) return false;
    if (root.ownerDocument?.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return true;
    glideSlide(root, slideClass, slideFrom, rectOf);
    if (fillFrom) glideFillOf(root, fillFrom, k);
    const anchoredEnd = root.style.justifyContent === 'flex-end';
    for (const [el, from] of before) {
        // The end layout, measured with the child's own transition suspended so a width still easing back from the press does not count.
        const held = el.style?.transition;
        if (el.style) el.style.transition = 'none';
        const to = rectOf(el);
        if (el.style) el.style.transition = held ?? '';
        const dx = from.left - to.left;
        if (dx === 0 || typeof el.animate !== 'function') continue;
        const dw = to.width - from.width;
        // Width changes about the anchored edge, so the left edge's offset follows it: the glide interpolates the left edge from its old to its new place.
        const shift = dw !== 0 && anchoredEnd ? dx - (to.width - from.width) : dx;
        const first = dw !== 0 ? { transform: `translateX(${shift}px)`, width: `${from.width}px` } : { transform: `translateX(${shift}px)` };
        const last = dw !== 0 ? { transform: 'translateX(0px)', width: `${to.width}px` } : { transform: 'translateX(0px)' };
        el.animate([first, last], { duration: 200, easing: 'ease-in-out' });
    }
    return true;
}

/** An element's box inside its holder's padding box, in the element's own px (k is the stage scale). */
function boxIn(el, holder, k) {
    const r = el.getBoundingClientRect?.(), h = holder.getBoundingClientRect?.();
    if (!r || !h) return undefined;
    return { left: (r.left - h.left) / k - (holder.clientLeft ?? 0), top: (r.top - h.top) / k - (holder.clientTop ?? 0), width: r.width / k, height: r.height / k };
}

/**
 * The glide of a selected fill (a Segmented's thumb): the fill the click turned on travels from the place of the segment it left, as one shape behind the labels. The
 * segment's own fill waits (transparent) while the shape travels, then takes over; the shape is a temporary element of the holder, never a layer.
 */
function glideFillOf(root, from, k) {
    const holder = root.parentElement, doc = root.ownerDocument;
    const view = doc?.defaultView;
    if (!holder || typeof doc?.createElement !== 'function' || typeof view?.getComputedStyle !== 'function') return;
    const to = boxIn(root, holder, k);
    const fill = view.getComputedStyle(root);
    if (!to || (from.left === to.left && from.width === to.width && from.top === to.top)) return;
    const thumb = doc.createElement('div');
    Object.assign(thumb.style, { position: 'absolute', zIndex: '-1', pointerEvents: 'none', left: `${to.left}px`, top: `${to.top}px`, width: `${to.width}px`, height: `${to.height}px`, background: fill.backgroundColor, borderRadius: fill.borderRadius });
    const held = { background: root.style.backgroundColor, transition: root.style.transition, position: holder.style.position, isolation: holder.style.isolation };
    root.style.transition = 'none';
    root.style.backgroundColor = 'transparent';
    if (view.getComputedStyle(holder).position === 'static') holder.style.position = 'relative';
    holder.style.isolation = 'isolate';
    holder.appendChild(thumb);
    const done = () => { thumb.remove(); root.style.backgroundColor = held.background; root.style.transition = held.transition; holder.style.position = held.position; holder.style.isolation = held.isolation; };
    if (typeof thumb.animate !== 'function') return done();
    const run = thumb.animate([{ left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` }, { left: `${to.left}px`, top: `${to.top}px`, width: `${to.width}px`, height: `${to.height}px` }], { duration: 200, easing: 'cubic-bezier(0.645, 0.045, 0.355, 1)' });
    run.onfinish = done;
    run.oncancel = done;
}

/**
 * The slide of a Tabs' ink bar: the bar of the tab the click turned on glides from the place and width of the bar it left (`from`, in the element's own px),
 * so one bar seems to move between the tabs. Nothing moves when the bar was not found or did not move.
 */
function glideSlide(root, slideClass, from, rectOf) {
    if (!slideClass || !from || !root.hasAttribute(root.getAttribute('data-toggle') ?? '')) return;
    const el = root.querySelector?.(`.${slideClass}`);
    if (!el || typeof el.animate !== 'function') return;
    const held = el.style?.transition;
    if (el.style) el.style.transition = 'none';
    const to = rectOf(el);
    if (el.style) el.style.transition = held ?? '';
    const dx = from.left - to.left, dw = to.width - from.width;
    if (dx === 0 && dw === 0) return;
    const first = dw !== 0 ? { transform: `translateX(${dx}px)`, width: `${from.width}px` } : { transform: `translateX(${dx}px)` };
    const last = dw !== 0 ? { transform: 'translateX(0px)', width: `${to.width}px` } : { transform: 'translateX(0px)' };
    el.animate([first, last], { duration: 200, easing: 'ease-in-out' });
}
