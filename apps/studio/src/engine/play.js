// Play: the DOM preview of a prototype, laid out like Figma's prototype viewer. A full window overlay mounts the descriptor tree of one
// frame (toDomTree) as real DOM and binds each node's mouse events to the player. Previous and next, Restart and every navigation go
// through the player, so the history stays consistent. Play reads the document and never writes it: the view settings live in the
// browser (localStorage), not in the document. The chrome (top bar, bottom controls) hides on a click that triggers nothing, and
// Ctrl+\ pins it hidden.
import { counterLabel, toDomTree, createPlayer, arrivalEffects, respond, playContext, eventFromDom, isDisabledTarget, transitionCss, timersFor, viewportLayout, chromeVisibility, stepFrame, counterText, resolveScalingMode, nextScalingMode, SCALING_MODES, showWave, flipToggle, applyPress, applyWindowPick, applyPageStep, applyMirror, dismissByKey, closeOnPick, closeOutsidePopups, hoverPopup, applyCalendar, applyTime, applyFill, startSliderDrag, sliderKey, calendarKey, applyClear, previewFill, popupKey, blurNumber, forwardFocus, startResizeDrag, strokeAreaAtSize, paintLayerOf, gradientRaster, overlayPlacement } from '@midas/builder-core';
import { applyStyle } from './styleApply.js';

/** Data URLs of the gradient rasters of angular and diamond strokes, by paint and size: the same paint at the same size is drawn once. */
const rasterUrls = new Map();
/**
 * An angular or diamond gradient as an image for a stroke layer: the canvas's own gradient drawing (gradientRaster) over the box and `pad` beyond it.
 * @param {any} paint
 * @param {number} w
 * @param {number} h
 * @param {number} pad
 * @returns {string}
 */
function rasterUrlOf(paint, w, h, pad) {
    const key = JSON.stringify([paint, w, h, pad]);
    let url = rasterUrls.get(key);
    if (!url) {
        url = gradientRaster(paint, w, h, pad, (cw, ch) => Object.assign(document.createElement('canvas'), { width: cw, height: ch })).canvas.toDataURL('image/png');
        if (rasterUrls.size >= 64) rasterUrls.delete(rasterUrls.keys().next().value);
        rasterUrls.set(key, url);
    }
    return url;
}

/** Paints the rasters a stroke overlay holds (the `image` elements that say what to draw in `data-raster`). */
function hydrateRasters(el) {
    for (const image of el.querySelectorAll('image[data-raster]')) {
        const { paint, w, h, pad } = JSON.parse(image.getAttribute('data-raster'));
        image.setAttribute('href', rasterUrlOf(paint, w, h, pad));
    }
}

const PREFS_KEY = 'midas.play';
const DEFAULT_PREFS = { mode: 'actual-size', background: '#1e1e20', hotspots: false, resetOnRestart: true };
/** How long the one-time "toolbar hidden" toast and the scaling label stay on screen. */
const TOAST_MS = 3000;
const MODE_LABEL_MS = 1000;
const MODE_LABELS = { 'actual-size': 'Actual size (100%)', responsive: 'Responsive', 'fit-width': 'Fit width', 'fit-width-and-height': 'Fit width and height' };
/** Constraints are not in the data model yet, so Responsive only adapts auto layout frames. Said under the mode, not hidden. */
const RESPONSIVE_NOTE = 'Auto layout frames adapt; plain frames keep fixed positions';
const ICONS = {
    sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="16" cy="6" r="2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="10" cy="12" r="2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="18" cy="18" r="2" fill="none" stroke="currentColor" stroke-width="2"/>',
    close: '<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    fullscreen: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>',
    chevronDown: '<path d="M6 9l6 6 6-6" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>',
    prev: '<path d="M15 6l-6 6 6 6" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>',
    next: '<path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>',
    restart: '<path d="M4 12a8 8 0 1 0 2.3-5.7M4 4v4h4" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>',
};

/** The view settings the user chose last, from the browser. A stored view mode is migrated; a value that cannot be read gives the defaults. */
function loadPlayPrefs() {
    let stored = {};
    try {
        const parsed = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
        if (parsed && typeof parsed === 'object') stored = parsed;
    }
    catch {
        stored = {};
    }
    const prefs = { ...DEFAULT_PREFS, ...stored };
    prefs.mode = 'mode' in stored ? resolveScalingMode(stored.mode) : DEFAULT_PREFS.mode;
    return prefs;
}

/** @param {typeof DEFAULT_PREFS} prefs */
function savePlayPrefs(prefs) {
    try {
        localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    }
    catch {
        // Storage can be blocked (private windows): the settings then last for this Play only.
    }
}

/** An icon button for the chrome. */
function iconButton(icon, label, extra = '') {
    return `<button type="button" class="play-icon-button" aria-label="${label}" title="${label}" ${extra}><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[icon]}</svg></button>`;
}

/** @param {string} text */
function escapeText(text) {
    return String(text).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/**
 * Whether a pointer is on the scrollbar of a layer that scrolls: past its content box on either axis. A scrollbar never triggers an
 * interaction.
 * @param {HTMLElement} el
 * @param {MouseEvent} e
 */
function onScrollbar(el, e) {
    if (el.scrollHeight <= el.clientHeight && el.scrollWidth <= el.clientWidth) return false;
    const r = el.getBoundingClientRect();
    return e.clientX > r.left + el.clientLeft + el.clientWidth || e.clientY > r.top + el.clientTop + el.clientHeight;
}

/**
 * Opens Play. Returns the function that closes it.
 * @param {{ data: { pages: any[], variables?: any }, startFrameId: string, name?: string, flows?: { id: string, name: string, startFrameId: string }[], pageFrames?: string[] }} options
 *   `data` is the document data, read only. `pageFrames` are the frames the previous and next controls walk through (the flow's page).
 */
export function openPlay({ data, startFrameId, name = 'Prototype', flows = [], pageFrames = [] }) {
    const ctx = playContext(data);
    const nodeById = new Map(data.pages.flatMap(p => (p.nodes || []).map(n => [n.id, n])));
    const prefs = loadPlayPrefs();
    let state = createPlayer(startFrameId);
    let frameId = startFrameId;
    // The styles of the frame on screen. Each open overlay adds its own frame's styles after them (see renderOverlays).
    let baseStyles = '';
    // The frame an overlay that dissolves in is opening now (set by apply, spent by renderOverlays).
    let fadingIn = null;
    // What the overlays on screen were drawn for (the frame and the open overlays). A layer is redrawn only when this changes: a pointer event
    // that changes nothing must not replace the overlay under the pointer, or a click on it never lands.
    let renderedOverlays = null;
    let flowStart = startFrameId;
    let menu = null;
    let chrome = { visible: true, pinnedHidden: false };
    let toastShown = false;
    /** The mouse press in progress: what it was on, and whether its events triggered an interaction. */
    let press = null;
    let lastWidth = 0;
    let lastHeight = 0;
    const timers = new Map();
    const transitions = new Set();
    let toastTimer = null;
    let labelTimer = null;

    const overlay = document.createElement('div');
    overlay.className = 'play-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-label', 'Play prototype');
    overlay.style.background = prefs.background;
    overlay.innerHTML = `
        <header class="play-topbar">
            <button type="button" class="play-flow-button" aria-haspopup="menu"><span class="play-flow-name">${escapeText(name)}</span> <span class="play-chevron">${'<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS.chevronDown + '</svg>'}</span></button>
            <span class="play-spacer"></span>
            ${iconButton('sliders', 'View options', 'aria-haspopup="menu"')}
            ${iconButton('fullscreen', 'Full screen')}
            ${iconButton('close', 'Close (Esc)')}
        </header>
        <div class="play-viewport"><div class="play-sizer"><div class="play-stage"></div></div></div>
        <footer class="play-bottom">
            <span class="play-badge" hidden></span>
            <div class="play-pill">
                <button type="button" class="play-icon-button" data-step="prev" aria-label="Previous frame" title="Previous frame">${'<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS.prev + '</svg>'}</button>
                <span class="play-counter"></span>
                <button type="button" class="play-icon-button" data-step="next" aria-label="Next frame" title="Next frame">${'<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS.next + '</svg>'}</button>
            </div>
            <div class="play-restart">
                <button type="button" class="play-icon-button" data-restart aria-label="Restart" title="Restart (R)">${'<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS.restart + '</svg>'}</button>
                <kbd>R</kbd>
            </div>
        </footer>
        <div class="play-menu play-view-menu" role="menu" hidden></div>
        <div class="play-menu play-flow-menu" role="menu" hidden></div>
        <div class="play-toast" role="status" hidden>Press Ctrl+\\ to show the toolbar</div>
        <div class="play-mode-label" role="status" hidden></div>
    `;
    const viewport = overlay.querySelector('.play-viewport');
    const sizer = overlay.querySelector('.play-sizer');
    const stage = overlay.querySelector('.play-stage');
    const counter = overlay.querySelector('.play-counter');
    const badge = overlay.querySelector('.play-badge');
    const toast = overlay.querySelector('.play-toast');
    const modeLabel = overlay.querySelector('.play-mode-label');
    const viewMenu = overlay.querySelector('.play-view-menu');
    const flowMenu = overlay.querySelector('.play-flow-menu');
    const styleEl = document.createElement('style');
    styleEl.setAttribute('data-play', '');
    document.head.append(styleEl);
    document.body.append(overlay);
    const resizeObserver = new ResizeObserver(() => onResize());
    resizeObserver.observe(viewport);
    // A stroke area is made for the design size: it is redrawn when its box is laid out at another (a frame resized by the window, a hug or fill box).
    const areaSources = new WeakMap(), areaDrawn = new WeakMap();
    const areaObserver = new ResizeObserver(entries => { for (const entry of entries) fitStrokeArea(entry.target, entry.borderBoxSize[0].inlineSize, entry.borderBoxSize[0].blockSize); });

    /**
     * Redraws a stroke overlay's area path at the size its box is laid out at. The area is a path of the core's stroke_area, which caches by outline and stroke, so a size
     * seen before is a lookup.
     * @param {Element} el the overlay (it carries the layer fields the area reads)
     * @param {number} w
     * @param {number} h
     */
    function fitStrokeArea(el, w, h) {
        if (!(w > 0 && h > 0)) return;
        let source = areaSources.get(el);
        if (!source) areaSources.set(el, source = JSON.parse(el.getAttribute('data-stroke-area')));
        const key = `${w}x${h}`;
        if ((areaDrawn.get(el) ?? `${source.w}x${source.h}`) === key) return;
        areaDrawn.set(el, key);
        const { d, rule } = strokeAreaAtSize(source, w, h), svg = el.querySelector('svg'), path = el.querySelector('path[data-area]');
        if (!svg || !path) return;
        svg.setAttribute('width', String(w));
        svg.setAttribute('height', String(h));
        svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
        path.setAttribute('d', d);
        path.setAttribute(path.hasAttribute('clip-rule') ? 'clip-rule' : 'fill-rule', rule);
        // A painted stroke redraws its paint at the new size too: a gradient's handles, a picture's extent and a raster are in the layer's own size.
        const painted = el.getAttribute('data-stroke-paint');
        if (!painted) return;
        const { id, paint, pad } = JSON.parse(painted), layer = paintLayerOf(paint, id, { w, h }, data.assets ?? {}, nid => nodeById.get(nid), { raster: true, pad });
        if (!layer) return;
        el.querySelector('[data-paint-defs]').innerHTML = layer.defs;
        el.querySelector('[data-paint-content]').innerHTML = layer.content;
        hydrateRasters(el);
    }

    /**
     * A descriptor as a DOM element. Elements of a node listen to its mouse events; the player decides what they do. A disabled layer,
     * and the scrollbar of a scrolling layer, trigger nothing.
     * @param {any} desc
     * @param {any[]} ancestors the descriptors this one sits in, outermost first
     * @returns {HTMLElement}
     */
    function mount(desc, ancestors = []) {
        const el = document.createElement(desc.tag);
        for (const [key, value] of Object.entries(desc.attrs ?? {})) {
            if (value === true) el.setAttribute(key, '');
            else if (value !== false && value !== undefined) el.setAttribute(key, String(value));
        }
        applyStyle(el, desc.style);
        if (desc.text !== undefined) el.textContent = desc.text;
        if (desc.html !== undefined) el.innerHTML = desc.html;
        // Any layer whose stroke is a raster (an angular or a diamond gradient) has it painted now; a frame's stroke area is also redrawn when its box is laid out at another size.
        if (desc.html?.includes('data-raster')) hydrateRasters(el);
        if (desc.attrs?.['data-stroke-area']) areaObserver.observe(el);
        if (desc.nodeId) {
            el.dataset.nodeId = desc.nodeId;
            if (ctx.interactionsOf(desc.nodeId).length) el.classList.add('play-hotspot');
            for (const type of ['click', 'mouseenter', 'mouseleave', 'mousedown', 'mouseup']) {
                el.addEventListener(type, e => {
                    // A click reaches every layer on its path: only the innermost layer under the pointer answers.
                    if (e.target.closest?.('[data-node-id]') !== el)
                        return;
                    if (isDisabledTarget(desc, ancestors) || onScrollbar(el, e))
                        return;
                    const event = eventFromDom(type, desc.nodeId);
                    if (!event) return;
                    const triggered = dispatch(event);
                    if (press && ['click', 'mousedown', 'mouseup'].includes(type)) press.triggered ||= triggered;
                });
            }
        }
        for (const child of desc.children ?? []) el.append(mount(child, [...ancestors, desc]));
        return el;
    }

    /**
     * Draws a frame at the current view mode. A moving or dissolving transition starts the entering frame from its `from` style and
     * clears it, so the CSS transition runs; the frame it replaces is removed when the transition ends.
     * @param {string} id
     * @param {any} transition
     */
    function renderFrame(id, transition) {
        const { root, styles, unsupported, problems } = toDomTree(data, id, { responsive: prefs.mode === 'responsive' });
        frameId = id;
        baseStyles = styles ?? '';
        styleEl.textContent = baseStyles;
        badge.hidden = !unsupported.length && !problems.length;
        badge.textContent = problems.length
            ? `Cannot draw this frame: ${problems.map(p => p.reason ?? p.dimension ?? p.state ?? 'problem').join(', ')}`
            : `${unsupported.length} layer${unsupported.length === 1 ? '' : 's'} not drawn`;
        badge.title = badge.textContent;
        updateControls();
        if (!root) return;
        const next = mount(root);
        next.classList.add('play-frame');
        next.dataset.frame = id;
        const old = stage.firstElementChild;
        const css = transition ? transitionCss(transition) : null;
        if (old && css && css.durationMs > 0) {
            next.style.transition = `transform ${css.durationMs}ms ${css.easing}, opacity ${css.durationMs}ms ${css.easing}`;
            Object.assign(next.style, css.from ?? {});
            stage.append(next);
            const done = setTimeout(() => {
                old.remove();
                transitions.delete(done);
            }, css.durationMs);
            transitions.add(done);
            requestAnimationFrame(() => requestAnimationFrame(() => {
                for (const key of Object.keys(css.from ?? {})) next.style[key] = '';
            }));
        }
        else {
            stage.replaceChildren(next);
        }
        layout();
    }

    /**
     * Draws the open overlays on the stage, the last one on top. Each is its frame, placed centred or against the trigger's layer (overlayPlacement),
     * in the stage's own units; its styles follow the frame on screen. Redrawn after every change of the state, so an overlay the state no longer
     * holds is removed. An overlay that dissolves in fades from transparent (the effect that opened it says so: `fadingIn`).
     */
    function renderOverlays() {
        const key = `${frameId}|${JSON.stringify(state.overlays)}`;
        if (key === renderedOverlays) return;
        renderedOverlays = key;
        // An overlay the state no longer holds leaves with its exit when it holds a template that has one (a Dialog, a Drawer; a plain frame goes at once): the template roots that have it (`data-exit`) play it and the frame fades, then it is removed.
        const stillOpen = new Set(state.overlays.map(o => o.frameId));
        const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        for (const el of stage.querySelectorAll(':scope > .play-overlay-frame')) {
            if (el.dataset.leaving) continue;
            if (reduced || stillOpen.has(el.dataset.frame) || !el.querySelector('[data-exit]')) { el.remove(); continue; }
            el.dataset.leaving = 'true';
            el.style.pointerEvents = 'none';
            for (const root of el.querySelectorAll('[data-exit]')) root.setAttribute('data-dismissed', '');
            el.style.transition = 'opacity var(--motion-duration-slow, 300ms) var(--motion-easing-out, ease)';
            requestAnimationFrame(() => { el.style.opacity = '0'; });
            setTimeout(() => el.remove(), 320);
        }
        const styles = [baseStyles];
        const stageRect = stage.getBoundingClientRect();
        const scale = stage.offsetWidth ? stageRect.width / stage.offsetWidth : 1;
        const stageSize = { w: stage.offsetWidth, h: stage.offsetHeight };
        state.overlays.forEach((open, index) => {
            const { root, styles: own } = toDomTree(data, open.frameId, { responsive: prefs.mode === 'responsive' });
            if (!root) return;
            styles.push(own ?? '');
            const el = mount(root);
            el.classList.add('play-overlay-frame');
            el.dataset.frame = open.frameId;
            const size = nodeById.get(open.frameId) ?? { w: 0, h: 0 };
            const anchorEl = open.placement === 'center' ? null : stage.querySelector(`:scope > .play-frame [data-node-id="${open.anchorId}"]`);
            let anchor = null;
            if (anchorEl) {
                const r = anchorEl.getBoundingClientRect();
                anchor = { x: (r.left - stageRect.left) / scale, y: (r.top - stageRect.top) / scale, w: r.width / scale, h: r.height / scale };
            }
            const at = overlayPlacement({ placement: open.placement, overlay: { w: size.w, h: size.h }, stage: stageSize, anchor });
            Object.assign(el.style, { position: 'absolute', left: `${Math.round(at.x)}px`, top: `${Math.round(at.y)}px`, zIndex: String(10 + index) });
            if (open.frameId === fadingIn) {
                el.style.transition = 'opacity 200ms ease';
                el.style.opacity = '0';
                requestAnimationFrame(() => requestAnimationFrame(() => { el.style.opacity = ''; }));
            }
            stage.append(el);
        });
        fadingIn = null;
        styleEl.textContent = styles.join('\n');
    }

    /**
     * Places the stage for the view mode. Responsive gives the frame the window; the other modes draw the frame at its size, scaled and
     * placed by `viewportLayout`. The sizer is as large as the drawn frame, so the window scrolls to it.
     */
    function layout() {
        const frame = nodeById.get(frameId);
        if (!frame) return;
        const responsive = prefs.mode === 'responsive';
        // The scrollbar mode is set before the window is measured: a scrollbar left over from the last mode would make the viewport read
        // narrower than the window, and the frame would be laid out at that width.
        viewport.style.overflow = responsive ? 'hidden' : 'auto';
        // The scrollbar space is always reserved in the fit modes: a scrollbar that appears only when the frame is taller than the window
        // would narrow the viewport, rescale the frame, and hide the scrollbar again, over and over (the flicker).
        viewport.style.scrollbarGutter = responsive ? 'auto' : 'stable';
        const vw = viewport.clientWidth, vh = viewport.clientHeight;
        lastWidth = vw;
        lastHeight = vh;
        const box = responsive ? { width: vw, height: vh } : { width: frame.w, height: frame.h };
        const placed = viewportLayout({ viewport: { width: vw, height: vh }, frame: box, mode: prefs.mode });
        sizer.style.width = `${Math.max(vw, placed.width)}px`;
        sizer.style.height = `${Math.max(vh, placed.height)}px`;
        // Whole pixels: a frame centred on a half pixel is drawn with its borders on the half, the canvas draws them on the pixel grid.
        Object.assign(stage.style, {
            left: `${Math.round(placed.offsetX)}px`, top: `${Math.round(placed.offsetY)}px`, width: `${box.width}px`, height: `${box.height}px`,
            transformOrigin: '0 0', transform: placed.scale === 1 ? '' : `scale(${placed.scale})`,
        });
    }

    /** The value's own parts follow the value as it is typed: the counter shows its length, the clear shows while the value is not empty. */
    function syncValueParts(input) {
        const root = input.parentElement;
        const counter = root.querySelector(':scope > [data-role="count"]');
        if (counter) counter.textContent = counterLabel(input.value, input.maxLength >= 0 ? input.maxLength : undefined);
        const clear = root.querySelector(':scope > [data-role="clear"]');
        if (clear) clear.hidden = input.value === '';
    }

    /** A click on the clear empties the value, as typing does; the value's parts follow it. */
    function clearValue(clear) {
        const input = clear.parentElement.querySelector(':scope > input[data-role="value"]');
        if (!input) return;
        input.value = '';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.focus();
    }

    /** Previous and next, and the counter, follow the frame on screen. */
    function updateControls() {
        const step = stepFrame(pageFrames, frameId, 'next');
        counter.textContent = counterText(pageFrames, frameId);
        counter.hidden = step.index < 0;
        overlay.querySelector('[data-step="prev"]').disabled = stepFrame(pageFrames, frameId, 'prev').prevDisabled;
        overlay.querySelector('[data-step="next"]').disabled = step.nextDisabled;
    }

    /** The window was resized. A frame that follows the window, or a scaled one, is drawn again. */
    function onResize() {
        if (viewport.clientWidth !== lastWidth || viewport.clientHeight !== lastHeight) layout();
    }

    /**
     * Runs what the player decided: navigates, opens links, and schedules or clears the timers of the frame it lands on.
     * @param {{ state: any, effects: any[] }} result
     */
    function apply({ state: next, effects }) {
        state = next;
        const navigation = effects.find(e => e.type === 'navigate');
        if (navigation) {
            for (const t of timers.values()) clearTimeout(t);
            timers.clear();
            renderFrame(navigation.to, navigation.transition);
            // The new frame replaced the stage's children, so the overlays are drawn again even if the state's overlays read the same.
            renderedOverlays = null;
        }
        // Overlays are drawn after the frame, so a navigation (which replaces the frame) keeps them only when the state does.
        const opened = effects.find(e => e.type === 'open-overlay');
        fadingIn = opened?.transition?.type === 'dissolve' ? opened.frameId : null;
        renderOverlays();
        for (const e of effects) {
            if (e.type === 'open-link') window.open(e.url, '_blank', 'noopener');
        }
        for (const t of timersFor(effects)) {
            timers.set(t.key, setTimeout(() => {
                timers.delete(t.key);
                dispatch({ type: 'timer', nodeId: t.nodeId, interactionId: t.interactionId });
            }, t.delayMs));
        }
    }

    /**
     * Sends one event to the player. Returns whether it triggered anything (a navigation, a link or a timer).
     * @param {any} event
     * @returns {boolean}
     */
    function dispatch(event) {
        const result = respond(state, event, ctx);
        apply(result);
        return result.effects.length > 0;
    }

    /** Restart goes back to the flow's start frame. The scroll position follows the Reset on restart setting. */
    function restart() {
        dispatch({ type: 'restart', startFrameId: flowStart });
        if (prefs.resetOnRestart) viewport.scrollTop = 0;
    }

    /** Puts a chrome state on screen. The class hides the top bar and the bottom controls with visibility, so they take no clicks or focus. */
    function applyChrome(next) {
        chrome = next;
        overlay.classList.toggle('chrome-hidden', !chrome.visible);
    }

    /**
     * Pins the chrome hidden, or shows it again. The first pin in a Play session says how to bring it back, for a few seconds.
     */
    function togglePinned() {
        if (menu !== null) openMenu(null);
        const wasPinned = chrome.pinnedHidden;
        applyChrome(chromeVisibility(chrome, { type: 'toggle-pinned' }));
        if (!wasPinned && chrome.pinnedHidden && !toastShown) {
            toastShown = true;
            toast.hidden = false;
            clearTimeout(toastTimer);
            toastTimer = setTimeout(() => { toast.hidden = true; }, TOAST_MS);
        }
    }

    /** The pointer moves: in the top edge zone the chrome shows. The zone is a position, not an element, so it blocks nothing. */
    function onPointerMove(e) {
        applyChrome(chromeVisibility(chrome, { type: 'pointer', y: e.clientY }));
    }

    /**
     * Records what a press is on, when it starts. A press with a menu open first closes the menu: that click keeps the chrome.
     * @param {PointerEvent} e
     */
    function onPointerDown(e) {
        if (menu !== null && !e.target.closest('.play-menu') && !e.target.closest('[aria-haspopup]')) {
            openMenu(null);
            press = { kind: 'chrome', triggered: false };
            return;
        }
        press = { kind: pressKind(e), triggered: false };
    }

    /**
     * What a press is on: the chrome or a menu, a scrollbar, a disabled layer, a Button, another layer, or an empty part of the window.
     * @param {PointerEvent} e
     */
    function pressKind(e) {
        const target = e.target;
        if (target.closest('.play-topbar, .play-bottom, .play-menu, .play-toast, .play-mode-label')) return 'chrome';
        const owner = target.closest('[data-node-id]');
        if (!owner) return 'empty';
        if (onScrollbar(owner, e)) return 'scroll';
        if (target.closest('[aria-disabled="true"]')) return 'disabled';
        return owner.tagName === 'BUTTON' ? 'button' : 'node';
    }

    /** Ends the press: the chrome hides when the press triggered nothing and was on an area that does nothing. */
    function finishPress() {
        if (!press) return;
        applyChrome(chromeVisibility(chrome, { type: 'click', target: press.kind, triggered: press.triggered }));
        press = null;
    }

    /** A disabled element never fires click, so a press on it ends at pointer up. */
    function onPointerUp() {
        if (press?.kind === 'disabled') finishPress();
    }

    /** @param {'view' | 'flow' | null} which */
    function openMenu(which) {
        menu = which;
        viewMenu.hidden = which !== 'view';
        flowMenu.hidden = which !== 'flow';
        if (which === 'view') renderViewMenu();
        if (which === 'flow') renderFlowMenu();
        applyChrome(chromeVisibility(chrome, { type: 'menu', open: which !== null }));
    }

    function renderViewMenu() {
        const item = mode => `<button type="button" role="menuitemradio" aria-checked="${prefs.mode === mode}" data-mode="${mode}"><span class="play-check">${prefs.mode === mode ? '✓' : ''}</span>${MODE_LABELS[mode]}</button>${mode === 'responsive' ? `<div class="play-menu-note">${RESPONSIVE_NOTE}</div>` : ''}`;
        viewMenu.innerHTML = `
            <div class="play-menu-heading">Scaling <span class="play-shortcut">Z</span></div>
            ${SCALING_MODES.map(item).join('')}
            <div class="play-menu-heading">Advanced settings</div>
            <label class="play-menu-row">Viewport background <input type="color" data-background value="${prefs.background}"></label>
            <label class="play-menu-row"><input type="checkbox" data-hotspots ${prefs.hotspots ? 'checked' : ''}> Show hotspot hints</label>
            <label class="play-menu-row"><input type="checkbox" data-reset ${prefs.resetOnRestart ? 'checked' : ''}> Reset on restart</label>
            <div class="play-menu-separator"></div>
            <button type="button" role="menuitem" data-hide-ui>Hide UI<span class="play-shortcut">Ctrl+\\</span></button>
        `;
    }

    function renderFlowMenu() {
        const choices = flows.length ? flows : [{ id: 'start', name: nodeById.get(flowStart)?.name ?? 'Start', startFrameId: flowStart }];
        flowMenu.innerHTML = choices.map(f => `<button type="button" role="menuitemradio" aria-checked="${f.startFrameId === flowStart}" data-flow="${f.startFrameId}"><span class="play-check">${f.startFrameId === flowStart ? '✓' : ''}</span>${escapeText(f.name)}</button>`).join('');
    }

    /**
     * Sets the view mode: saved, drawn again, and the menu's checkmark follows if it is open.
     * @param {string} mode
     */
    function setMode(mode) {
        prefs.mode = mode;
        savePlayPrefs(prefs);
        renderFrame(frameId, null);
        if (menu === 'view') renderViewMenu();
    }

    /** Z moves to the next view mode, and names it for a moment. */
    function cycleMode() {
        setMode(nextScalingMode(prefs.mode));
        modeLabel.textContent = MODE_LABELS[prefs.mode];
        modeLabel.hidden = false;
        clearTimeout(labelTimer);
        labelTimer = setTimeout(() => { modeLabel.hidden = true; }, MODE_LABEL_MS);
    }

    /** @param {MouseEvent} e */
    function onMenuClick(e) {
        const mode = e.target.closest('[data-mode]');
        if (mode) {
            setMode(mode.dataset.mode);
            return;
        }
        if (e.target.closest('[data-hide-ui]')) {
            togglePinned();
            return;
        }
        const flow = e.target.closest('[data-flow]');
        if (flow) {
            flowStart = flow.dataset.flow;
            openMenu(null);
            restart();
        }
    }

    /** A key typed into a field (the background colour, a checkbox) is not a shortcut. */
    const typing = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;

    /** @param {KeyboardEvent} e */
    function onKey(e) {
        // The editor's own shortcuts (Delete, arrows, ...) must not act on the document while Play is open.
        e.stopPropagation();
        // A shown popup takes its keys first: Escape closes it, the arrows and Enter move and pick (see popup.js).
        if (popupKey(overlay, e.key, e.target)) { e.preventDefault(); return; }
        // A focused slider steps with the arrows, Page Up and Down, Home and End.
        if (sliderKey(e.target, e.key, e.shiftKey)) { e.preventDefault(); return; }
        // A calendar moves its focused cell with the arrows, Page Up and Down, Home and End, and chooses it with Enter or Space.
        if (calendarKey(e.target, e.key)) { e.preventDefault(); return; }
        if (e.key === 'Shift') overlay.classList.add('hotspots-held');
        if (e.key === 'Escape') {
            // An open dialog that takes Escape closes first; Play closes only when nothing was dismissed.
            if (menu !== null) openMenu(null);
            else if (!dismissByKey(overlay, 'Escape')) close();
            return;
        }
        if (e.ctrlKey && e.key === '\\') {
            e.preventDefault();
            togglePinned();
            return;
        }
        if (e.ctrlKey || e.metaKey || e.altKey || typing(e)) return;
        // Play owns these keys: preventDefault keeps a browser's own single-key shortcut (Opera maps Z to Back) from also acting.
        if (e.key === 'r' || e.key === 'R') { e.preventDefault(); restart(); }
        if (e.key === 'z' || e.key === 'Z') { e.preventDefault(); cycleMode(); }
    }

    /** @param {KeyboardEvent} e */
    function onKeyUp(e) {
        if (e.key === 'Shift') overlay.classList.remove('hotspots-held');
    }

    // A hover popup (a Tooltip's bubble) shows while the pointer or the focus is inside its root (see hoverPopup).
    overlay.addEventListener('pointerover', e => hoverPopup(e.target, e.relatedTarget, true));
    overlay.addEventListener('pointerout', e => hoverPopup(e.target, e.relatedTarget, false));
    overlay.addEventListener('focusin', e => hoverPopup(e.target, e.relatedTarget, true));
    overlay.addEventListener('focusout', e => hoverPopup(e.target, e.relatedTarget, false));
    // The pointer over a star previews the rating a click would give (see fill-play.js).
    overlay.addEventListener('pointerover', e => previewFill(e.target, true));
    overlay.addEventListener('pointerout', e => { if (!e.relatedTarget?.closest?.('[data-fill-by]')) previewFill(e.target, false); });
    overlay.addEventListener('pointerdown', onPointerDown, true);
    overlay.addEventListener('pointerup', onPointerUp);
    overlay.addEventListener('click', e => {
        // A key press (Enter on a focused control) is a click with no pointer: it is not a press the chrome judges.
        if (e.detail === 0) press = null;
        // A link draws its href, but a click in Play stays in Play: the stage is not a page to leave.
        if (e.target.closest?.('.play-stage a[href]')) e.preventDefault();
        // A click on the stage where no layer is (the frame's empty area, or the overlay's) is a click outside every layer: it closes the topmost
        // overlay that closes on outside clicks. A click on a layer is answered by that layer's own listener.
        if (state.overlays.length && e.target.closest?.('.play-stage') && !e.target.closest('[data-node-id]')) dispatch({ type: 'pointer', nodeId: null, trigger: 'on-click' });
        finishPress();
        const waveHost = e.target.closest?.('.play-stage [data-wave]');
        if (waveHost && !waveHost.hasAttribute('data-blocked')) showWave(waveHost);
        // A toggle control (Checkbox, Radio, Switch) turns its state on or off; a disabled one ignores the click (see flipToggle).
        const toggle = e.target.closest?.('.play-stage [data-toggle]');
        // A press glyph inside a toggle (a Tab's close) acts on its own: it does not flip the toggle as well.
        if (toggle && !e.target.closest?.('[data-press]')) flipToggle(toggle);
        // A selectable item of a mirrored box (a Select option) writes its label into the owner's text (see mirror.js).
        if (toggle && !e.target.closest?.('[data-press]')) applyMirror(toggle);
        if (toggle && !e.target.closest?.('[data-press]')) closeOnPick(toggle);
        // A pressable glyph (a password's eye, a number input's arrows) acts on its control (see applyPress).
        closeOutsidePopups(overlay, e.target);
        applyPress(e.target);
        // A calendar's arrows, title and month or year cells move its view (see calendar-play.js).
        applyCalendar(e.target);
        // A time panel's options and actions write the time into its field (see time-play.js).
        applyTime(e.target);
        // A rating's stars fill up to the one clicked (see fill-play.js).
        applyFill(e.target);
        // A picker's clear button empties it (see picker-play.js).
        applyClear(e.target);
        // A number of a windowed page list sets the page and re-labels the list (see window.js).
        applyWindowPick(e.target);
        applyPageStep(e.target);
        // A click on the padding of a text box focuses its field, so the whole box acts as the field (see forwardFocus).
        forwardFocus(e.target);
        const clear = e.target.closest?.('[data-role="clear"]');
        if (clear) return clearValue(clear);
        const step = e.target.closest('[data-step]');
        if (step && !step.disabled) {
            const { target } = stepFrame(pageFrames, frameId, step.dataset.step);
            if (target) dispatch({ type: 'navigate', frameId: target });
            return;
        }
        if (e.target.closest('[data-restart]')) return restart();
        if (e.target.closest('.play-flow-button')) return openMenu(menu === 'flow' ? null : 'flow');
        if (e.target.closest('[aria-label="View options"]')) return openMenu(menu === 'view' ? null : 'view');
        if (e.target.closest('[aria-label="Full screen"]')) {
            if (document.fullscreenElement) document.exitFullscreen?.();
            else overlay.requestFullscreen?.();
            return;
        }
        if (e.target.closest('[aria-label="Close (Esc)"]')) return close();
        if (e.target.closest('.play-menu')) return onMenuClick(e);
    });
    overlay.addEventListener('input', e => {
        if (e.target.matches('input[data-role="value"],textarea[data-role="value"]')) syncValueParts(e.target);
    });
    // A number input losing focus commits the typed number, or restores the last committed value when the text is not a number (see blurNumber).
    overlay.addEventListener('focusout', e => {
        if (e.target.matches?.('input[data-committed]')) blurNumber(e.target);
    });
    // The grip of a resizable text area drags the height of its field within the rows its tokens give it, vertically only. The stage may be scaled, so the pointer moves in
    // the element's own px (the client width over the layout width).
    overlay.addEventListener('pointerdown', e => {
        const grip = e.target.closest?.('[data-press="resize"]');
        const box = grip?.closest('[data-field-box]');
        if (!grip || !box) return;
        const k = box.getBoundingClientRect().width / box.offsetWidth || 1;
        const drag = startResizeDrag(box, e.clientY / k, el => getComputedStyle(el));
        if (!drag) return;
        e.preventDefault();
        const move = m => drag.move(m.clientY / k);
        const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
    });
    // A slider's rail drags its value: the rail, the thumbs and the pointer are all measured in client px, so the stage's scale does not matter.
    overlay.addEventListener('pointerdown', e => {
        const root = e.target.closest?.('[data-slider]');
        if (!root) return;
        const drag = startSliderDrag(e.target, e.clientX);
        if (!drag) return;
        e.preventDefault();
        root.focus?.();
        const move = m => drag.move(m.clientX);
        const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
    });
    overlay.addEventListener('change', e => {
        if (e.target.matches('[data-background]')) {
            prefs.background = e.target.value;
            overlay.style.background = prefs.background;
        }
        else if (e.target.matches('[data-hotspots]')) prefs.hotspots = e.target.checked;
        else if (e.target.matches('[data-reset]')) prefs.resetOnRestart = e.target.checked;
        else return;
        savePlayPrefs(prefs);
        overlay.classList.toggle('hotspots-on', prefs.hotspots);
    });
    overlay.classList.toggle('hotspots-on', prefs.hotspots);

    document.addEventListener('keydown', onKey, true);
    document.addEventListener('keyup', onKeyUp, true);
    document.addEventListener('pointermove', onPointerMove, true);

    /** Closes Play: removes the overlay and its style, and cancels every timer and transition. The document is not touched. */
    function close() {
        if (!overlay.isConnected) return;
        for (const t of timers.values()) clearTimeout(t);
        timers.clear();
        for (const t of transitions) clearTimeout(t);
        transitions.clear();
        clearTimeout(toastTimer);
        clearTimeout(labelTimer);
        resizeObserver.disconnect();
        areaObserver.disconnect();
        document.removeEventListener('keydown', onKey, true);
        document.removeEventListener('keyup', onKeyUp, true);
        document.removeEventListener('pointermove', onPointerMove, true);
        if (document.fullscreenElement) document.exitFullscreen?.();
        overlay.remove();
        styleEl.remove();
    }

    renderFrame(startFrameId, null);
    // The start frame is an arrival too: its after-delay interactions run from the start (apply schedules them).
    apply({ state, effects: arrivalEffects(startFrameId, ctx) });
    return close;
}
