// Shared pieces of the browser parity tests: the isolated stage the components are made on, the Components panel create, the Behavior
// tab's props, the canvas and Play measurements, and the comparison of the two. Used by strict-parity and export-parity.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ARTIFACTS, ROOT, cornerColour, edgeCheck, integerClip, pixelDiff, settle, shotNode } from './harness.mjs';
import { ICON_PREFIX, ICON_SET, iconNodes } from '../../../../packages/builder-core/src/behavior-engine/icon-set.js';

export const FIXTURE = resolve(ROOT, 'testing.midas');
// The pair crops: the root's box plus this padding, the same in both shots. Both are taken at zoom 1 (one document unit per CSS pixel).
export const PAD = 8;
// Both crops of a pair are the root's own box: the frame is the stage, so a pad would be clipped on one side only (the canvas has room outside the frame, Play does not).
export const CROP_PAD = 0;
// The gates: a layer's box, the outline and the root width, in CSS pixels. The pixel share is gated at 1.5% of the frame.
export const TOLERANCE_PX = 0.5;
export const ROOT_WIDTH_TOLERANCE_PX = 0.1;
// docs/parity.md §5 (2026-12-11): a colour difference per pixel up to 0.08 (of 1, here 20 of 255) is the same; the share of pixels that
// differ may not exceed 1.5% of the frame. The residue of the rasterizer (AGENTS.md) is inside that share.
export const COLOUR_TOLERANCE = Math.round(0.08 * 255);
export const PIXEL_SHARE_LIMIT = 0.015;

/**
 * The testing file with its stage moved to an isolated page: the Testing page keeps one empty frame far from the canvas's centre, so
 * the components made for the test sit on nothing else. Returns the path of the written file.
 */
export function isolatedStage({ icons = true, allIcons = false, name = 'strict-parity.midas' } = {}) {
    const data = JSON.parse(readFileSync(FIXTURE, 'utf8'));
    // The bundle's icons (Generate Design System makes them; templateAlone does not): a template whose slot asks for a glyph draws nothing without it.
    if (allIcons) {
        const components = data.pages.find(p => p.name === 'Components');
        const have = new Set(components.nodes.map(n => n.name));
        for (const entry of ICON_SET) if (!have.has(ICON_PREFIX + entry.name)) components.nodes.push(...iconNodes(entry, key => 'pi-' + key.replace(/[^a-zA-Z0-9]+/g, '-')));
    }
    // Without the icon library, the Components page keeps no Icon/ component (nor anything inside one).
    if (!icons) {
        const components = data.pages.find(p => p.name === 'Components');
        const iconIds = new Set(components.nodes.filter(n => n.name.startsWith('Icon/')).map(n => n.id));
        components.nodes = components.nodes.filter(n => !iconIds.has(n.id) && !iconIds.has(n.parentId));
    }
    for (const page of data.pages) {
        if (page.name !== 'Testing') continue;
        const stage = page.nodes.find(n => n.parentId == null && n.type === 'frame');
        page.nodes = [{ ...stage, id: 'strict-stage', name: 'Stage', x: -5000, y: -5000, w: 100, h: 100, clip: true, component: false, isInstance: false, sourceId: undefined, parentId: null, layout: 'none', behavior: undefined, vars: undefined, varModes: undefined }];
        data.pageId = page.id;
    }
    mkdirSync(ARTIFACTS, { recursive: true });
    const file = resolve(ARTIFACTS, name);
    writeFileSync(file, JSON.stringify(data));
    return file;
}

/**
 * Builds the template components with the Assets tab's one button (Generate Design System: every registered template on the Design System page, each with a
 * demo instance) the first time, then selects the demo instance of `templateId`. A second call finds the page built and only selects.
 */
export async function createFromPanel(page, templateId) {
    await page.getByRole('button', { name: 'Components' }).first().click();
    await settle(page, 4);
    const built = await page.evaluate(() => window.midas.doc.data.pages.some(p => p.name === 'Design System'));
    if (!built) {
        await page.locator('[data-generate-design-system]').click();
        await page.waitForFunction(() => window.midas.doc.page?.name === 'Design System', null, { timeout: 30000 });
        await settle(page, 8);
    }
    return page.evaluate(templateId => {
        const nodes = window.midas.doc.data.pages.find(p => p.name === 'Design System').nodes;
        const master = nodes.find(n => n.component && n.behavior?.templateId === templateId);
        const instance = nodes.find(n => n.isInstance && n.sourceId === master.id);
        window.midas.select([instance.id]);
        return instance.id;
    }, templateId);
}

/**
 * One template's master built alone (a frame made a component, its template applied, Auto Fix until nothing is left, no Generate Design System: that
 * builds every template and is the slow part of a test), then instantiated. Returns the instance's id.
 */
export async function templateAlone(page, templateId, { name = templateId, w = 40, h = 40 } = {}) {
    const master = await page.evaluate(({ name, w, h }) => { const n = window.midas.createAtCenter('frame', { name, w, h }); window.midas.select([n.id]); return n.id; }, { name, w, h });
    await page.locator('#inspector-tab-behavior').click();
    await page.locator('[data-bp="frame-template"]').selectOption(templateId);
    await page.keyboard.press('Control+Alt+k');
    await settle(page, 4);
    for (let run = 0; run < 3; run++) {
        await page.evaluate(id => window.midas.select([id]), master);
        await page.locator('#inspector-tab-behavior').click();
        // Auto Fix is shown only while something is fixable: once nothing is left, the loop ends.
        if (!(await page.locator('[data-bp-action="auto-fix"]').count())) break;
        await page.locator('[data-bp-action="auto-fix"]').click();
        await settle(page, 4);
        for (let step = 0; step < 2; step++) {
            const dialog = page.locator('.mc-btn.primary');
            if (await dialog.count()) { await dialog.first().click(); await settle(page, 4); }
        }
    }
    await page.evaluate(id => window.midas.instantiate(id), master);
    await settle(page, 4);
    return page.evaluate(id => window.midas.doc.data.pages.flatMap(p => p.nodes).find(n => n.isInstance && n.sourceId === id)?.id, master);
}

/** Sets a prop in the Behavior tab: a checkbox for a boolean, a text field for the value. */
export async function setProp(page, name, value) {
    await page.locator('#inspector-tab-behavior').click();
    const field = page.locator(`[data-bp-prop="${name}"]`).first();
    if (typeof value === 'boolean') {
        // A write redraws the panel, which replaces the input: check() would verify the detached handle and time out.
        // Click when it differs, then wait for the state on the page, which re-finds the row.
        if (await field.isChecked() !== value) await field.click({ force: true });
        await page.waitForFunction(([sel, v]) => document.querySelector(sel)?.checked === v, [`[data-bp-prop="${name}"]`, value]);
    }
    else if (value === null) {
        // A user clears a number field by selecting its text and pressing Delete, then Enter.
        await field.focus();
        await field.evaluate(el => el.select());
        await page.keyboard.press('Delete');
        await page.keyboard.press('Enter');
    }
    else if (await field.evaluate(el => el.getAttribute('data-bp-action') === 'segment')) {
        // An enum prop shown as segments: press the segment with the value.
        await page.locator(`[data-bp-prop="${name}"][data-bp-value="${value}"]`).first().click();
    }
    else if (await field.evaluate(el => el.tagName === 'SELECT')) {
        // An enum prop shown as a dropdown is a select: choose the option.
        await field.selectOption(String(value));
    }
    else {
        await field.fill(String(value));
        await field.press('Enter');
    }
    await settle(page, 4);
}

/** Every node of an instance, its root first, with the canvas box relative to the root and whether it is shown. */
export const canvasTree = (page, rootId) => page.evaluate(rootId => {
    const root = window.midas.doc.world(rootId);
    const out = [];
    const walk = id => {
        for (const c of window.midas.doc.children(id)) {
            const w = window.midas.doc.world(c.id);
            out.push({ id: c.id, name: c.name, shown: !w.hidden && c.visible !== false, box: { x: w.box.x - root.box.x, y: w.box.y - root.box.y, w: w.box.w, h: w.box.h } });
            walk(c.id);
        }
    };
    out.unshift({ id: rootId, name: window.midas.doc.get(rootId).name, shown: true, box: { x: 0, y: 0, w: root.box.w, h: root.box.h } });
    walk(rootId);
    return out;
}, rootId);

/**
 * Opens Play on the instance (selected), measures its elements relative to its root, saves a screenshot of the root's Play element to
 * `name`, and closes Play. Animations are read at rest.
 */
export async function playTree(page, rootId, name, clipSize = null, background = '#ffffff', pad = PAD, mode = 'responsive', open = null) {
    await page.evaluate(id => window.midas.select([id]), rootId);
    await page.locator('#play').click();
    await page.waitForSelector('.play-overlay');
    // Responsive (1:1, the frame takes the window), so Play and the canvas are the same scale and nothing spills off the left edge: Actual size
    // centres a frame wider than the window, and the part that spills left cannot be scrolled to. The viewport is white unless the caller gives the
    // canvas's backdrop: Play's default dark background would hide a dark stroke, and the pixels compared are the component's own box.
    await page.locator('.play-overlay [aria-label="View options"]').click();
    await page.locator('.play-overlay [data-background]').evaluate((el, background) => {
        el.value = background;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
    }, background);
    await page.locator(`.play-overlay [data-mode="${mode}"]`).click();
    // The view menu stays open after a choice, and its panel would sit on the shot: Esc closes an open menu first (prototype-spec.md).
    if (await page.locator(`.play-overlay [data-mode="${mode}"]`).isVisible()) await page.keyboard.press('Escape');
    // The top bar (the file name) shows over the frame until a click triggers nothing: a click on empty viewport (its far corner, so no pressable component is under it) hides it, or it covers the component.
    const centre = await page.locator('.play-overlay .play-viewport').boundingBox();
    await page.mouse.click(centre.x + centre.width - 8, centre.y + centre.height - 8);
    await page.waitForSelector('.play-overlay.chrome-hidden');
    // The click above left the pointer over the component (its hover colour would be measured) and focus on it (an Input's focus ring); the canvas has neither.
    await page.mouse.move(2, 2);
    // A popup the canvas draws is open in Play when measured: a hover popup (a Tooltip's bubble) while the pointer is on its root, a press popup (a Popover's
    // panel) after a click on its trigger. The canvas draws it always, so Play must show it too.
    if (open === 'hover') { const r = await page.locator(`.play-overlay [data-node-id="${rootId}"]`).boundingBox(); await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await settle(page, 4); }
    if (open === 'press') { const t = await page.locator(`.play-overlay [data-node-id="${rootId}"] [data-press="toggle"]`).first().boundingBox(); await page.mouse.click(t.x + t.width / 2, t.y + t.height / 2); await settle(page, 4); }
    // Focus moves to the overlay itself, not to the body: Escape (below) is read by the overlay, and only from inside it.
    await page.evaluate(() => { const o = document.querySelector('.play-overlay'); o.tabIndex = -1; o.focus({ preventScroll: true }); });
    // The stage is laid out at scale 1 (no transform) before anything is measured; the frames after it let the layout and the first paint settle.
    await page.waitForFunction(() => { const s = document.querySelector('.play-overlay .play-stage'); return !!s && (s.style.transform === '' || s.style.transform === 'none'); });
    await settle(page, 6);
    await page.evaluate(() => document.getAnimations().forEach(anim => anim.cancel()));
    // The pixels are compared at rest: the canvas draws no animation, so Play has none either (loops, pulses and spins are switched off; transitions are left as they are, switching them off moved a text label's measure).
    await page.evaluate(() => { const st = document.createElement('style'); st.id = 'parity-rest'; st.textContent = '.play-overlay *, .play-overlay *::before, .play-overlay *::after { animation: none !important; }'; document.head.append(st); });
    const measured = await page.evaluate(rootId => {
        const overlay = document.querySelector('.play-overlay');
        const rootEl = overlay.querySelector(`[data-node-id="${rootId}"]`);
        if (!rootEl) return null;
        const r0 = rootEl.getBoundingClientRect();
        const boxes = {};
        for (const el of rootEl.querySelectorAll('[data-node-id]')) {
            const r = el.getBoundingClientRect();
            boxes[el.getAttribute('data-node-id')] = { w: r.width, h: r.height, dx: r.x - r0.x, dy: r.y - r0.y };
        }
        boxes[rootId] = { w: r0.width, h: r0.height, dx: 0, dy: 0 };
        const unmapped = [];
        for (const el of rootEl.querySelectorAll('*')) {
            if (el.closest('[data-node-id]') !== el && el.closest('[data-node-id]')) continue;
            if (el.hasAttribute('data-node-id')) continue;
            const visible = el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().height > 0;
            const text = [...el.childNodes].some(n => n.nodeType === Node.TEXT_NODE && n.textContent.trim() !== '');
            if ((text || el.tagName === 'INPUT') && visible) unmapped.push(`${el.tagName.toLowerCase()}.${el.className}`);
        }
        return { rootWidth: r0.width, rootHeight: r0.height, boxes, unmapped };
    }, rootId);
    if (measured) {
        // A component far down the Design System page (the Divider is made last) is scrolled to before its shot. It is centred, not just brought
        // into view: at the bottom edge the shot's padding runs past the viewport and is cut short.
        await page.locator(`.play-overlay [data-node-id="${rootId}"]`).evaluate(el => el.scrollIntoView({ block: 'center', inline: 'center' }));
        const r = await page.locator(`.play-overlay [data-node-id="${rootId}"]`).boundingBox();
        await page.screenshot({ path: resolve(ARTIFACTS, `${name}-play.png`), clip: { ...integerClip({ x: r.x, y: r.y, w: r.width, h: r.height }, pad), ...(clipSize ? { width: clipSize.width, height: clipSize.height } : {}) } });
    }
    // The rest style is for this measurement only: a later Play run (the Spin test reads motion) animates again.
    await page.evaluate(() => document.getElementById('parity-rest')?.remove());
    // Esc closes Play: the close button is hidden with the chrome.
    await page.keyboard.press('Escape');
    // A dialog with Close on Esc takes the first Escape out of the frame, so Play closes on the second (it closes only when no element was dismissed).
    // An open popup takes an Escape too (a Tooltip's bubble shown by the pointer): each press closes one layer, so Play closes on the first press that finds none.
    for (let i = 0; i < 3 && await page.locator('.play-overlay').count(); i++) { await page.keyboard.press('Escape'); await settle(page, 2); }
    await page.waitForSelector('.play-overlay', { state: 'detached' });
    return measured;
}

/** One row of the report: the canvas tree against the Play tree at one Size mode and state. */
export function compare(canvas, play) {
    // Play is at actual size, so one document unit is one CSS pixel: no scale to fit either box to the other.
    const scale = 1;
    const rows = [];
    for (const node of canvas) {
        if (!node.shown) continue;
        const el = play.boxes[node.id];
        if (!el) {
            rows.push({ name: node.name, id: node.id, missing: true });
            continue;
        }
        const d = { x: el.dx / scale - node.box.x, y: el.dy / scale - node.box.y, w: el.w / scale - node.box.w, h: el.h / scale - node.box.h };
        rows.push({ name: node.name, id: node.id, canvas: node.box, play: { x: el.dx / scale, y: el.dy / scale, w: el.w / scale, h: el.h / scale }, delta: +Math.max(...Object.values(d).map(Math.abs)).toFixed(2) });
    }
    return { rows, unmapped: play.unmapped };
}


/**
 * Measures one pair at the state the components are in: the canvas shot and the Play shot at the same crop, the geometry of every shown
 * layer, the outline on each side, the root width and the pixel share. Returns the measurements and the gate failures (empty when the
 * pair passes); the pair images are written under the pair name.
 */
/**
 * The canvas-shot rects (device px) of the empty content slots: the canvas draws each as an editor placeholder, which Play does not draw. The rects
 * are for the pixel diff only; the geometry rows still compare each slot's box. Two device px of margin cover a fractional clip origin.
 */
async function placeholderRects(page, rootId, pad) {
    return page.evaluate(([rootId, pad]) => {
        const dpr = window.devicePixelRatio || 1;
        const root = window.midas.doc.world(rootId).box;
        const out = [];
        const walk = id => {
            for (const c of window.midas.doc.children(id)) {
                if (c.propBind?.slot && window.midas.doc.children(c.id).length === 0) {
                    const b = window.midas.doc.world(c.id).box;
                    out.push({ x: Math.floor((pad + b.x - root.x) * dpr) - 2, y: Math.floor((pad + b.y - root.y) * dpr) - 2, w: Math.ceil(b.w * dpr) + 4, h: Math.ceil(b.h * dpr) + 4 });
                }
                walk(c.id);
            }
        };
        walk(rootId);
        return out;
    }, [rootId, pad]);
}

export async function measurePair(page, browser, id, label, pair, { outline = true, outlineFromBox = false, tolerance = TOLERANCE_PX, rootTolerance = ROOT_WIDTH_TOLERANCE_PX, matchBackdrop = false, maskEdges = false, playMode = 'responsive', open = null, pixelShare = PIXEL_SHARE_LIMIT } = {}) {
    await page.evaluate(() => window.midas.select([]));
    await page.mouse.move(2, 2);
    await settle(page, 3);
    const canvasShot = await shotNode(page, id, pair + '-canvas', CROP_PAD, 1);
    const canvas = await canvasTree(page, id);
    // A root with no fill shows the canvas stage behind it, so Play's viewport takes the same colour when `matchBackdrop` is set: the diff then compares the
    // component's ink, not two different backgrounds.
    const background = matchBackdrop ? await cornerColour(browser, canvasShot.file) : '#ffffff';
    // The canvas sets the crop size: both shots are the same size, so a width that rounds across a whole pixel cannot differ between them.
    const play = await playTree(page, id, pair, { width: canvasShot.clip.width, height: canvasShot.clip.height }, background, CROP_PAD, playMode, open);
    if (!play) return { failures: [label + ': Play draws no component'] };
    const { rows, unmapped } = compare(canvas, play);
    const ignore = await placeholderRects(page, id, CROP_PAD);
    // A hover popup is measured with the pointer on its root, which is on the trigger: the trigger's own hover colour (a Button's) is not the popup's, so the
    // trigger's pixels are left out of the share. Its boxes are still compared above, and its own suite (Button) compares its colours.
    const triggerRects = open ? await page.evaluate(([rootId, pad]) => {
        const dpr = window.devicePixelRatio || 1;
        const root = window.midas.doc.world(rootId).box;
        const trig = window.midas.doc.children(rootId).find(c => c.name === 'trigger');
        const b = trig ? window.midas.doc.world(trig.id).box : null;
        return b ? [{ x: Math.floor((pad + b.x - root.x) * dpr) - 2, y: Math.floor((pad + b.y - root.y) * dpr) - 2, w: Math.ceil(b.w * dpr) + 4, h: Math.ceil(b.h * dpr) + 4 }] : [];
    }, [id, CROP_PAD]) : [];
    const diff = await pixelDiff(browser, resolve(ARTIFACTS, pair + '-canvas.png'), resolve(ARTIFACTS, pair + '-play.png'), resolve(ARTIFACTS, pair + '-diff.png'), { inset: CROP_PAD * 2, tolerance: COLOUR_TOLERANCE, ignore: [...ignore, ...triggerRects], maskEdges });
    // The outline is the root's own box: both sides' width and height from the boxes, not the pixel edges of the shots (a half-pixel sub-pixel
    // position moves a pixel edge by up to 0.7px while the boxes agree within 0.02px).
    const boxEdges = { found: true, delta: Math.max(Math.abs(rows[0].canvas.w - rows[0].play.w), Math.abs(rows[0].canvas.h - rows[0].play.h)) };
    const edges = !outline ? { found: true, delta: 0 } : outlineFromBox ? boxEdges : await edgeCheck(browser, resolve(ARTIFACTS, pair + '-canvas.png'), resolve(ARTIFACTS, pair + '-play.png'), { inset: CROP_PAD * 2 });
    const failures = [];
    if (outline && !edges.found) failures.push(label + ': the outline is not found on both shots');
    else if (outline && edges.delta > tolerance) failures.push(label + ': the outline differs by ' + edges.delta.toFixed(2) + ' px (width, height or centre)');
    const rootRow = rows[0];
    if (Math.abs(rootRow.canvas.w - rootRow.play.w) > rootTolerance) failures.push(label + ': root width ' + rootRow.canvas.w.toFixed(4) + ' on the canvas, ' + rootRow.play.w.toFixed(4) + ' in Play');
    if (diff.sizeA.join() !== diff.sizeB.join()) failures.push(label + ': canvas and Play crops differ in size');
    else if (diff.changed / diff.pixels > pixelShare) failures.push(label + ': ' + (100 * diff.changed / diff.pixels).toFixed(1) + '% of pixels differ');
    for (const row of rows) {
        if (row.missing) failures.push(label + ': ' + row.name + ' is on the canvas but not in Play');
        else if (row.delta > tolerance) failures.push(label + ': ' + row.name + ' differs by ' + row.delta + 'px (canvas ' + JSON.stringify(row.canvas) + ', Play ' + JSON.stringify(row.play) + ')');
    }
    for (const u of unmapped) failures.push(label + ': Play draws ' + u + ' with no node');
    return { rows, unmapped, diff, edges, failures };
}

/**
 * Places a component in a frame of its own, as the Design tab does: Play starts at the frame that holds the selection, and a loose instance has none
 * (the Prototype panel's frame options and Play's header then miss it). The frame is sized to the component with room around it.
 */
export async function frameComponent(page, id, { fill = null } = {}) {
    await page.evaluate(([id, fill]) => window.midas.transaction('Frame the component', () => {
        const doc = window.midas.doc; const inst = doc.get(id);
        const w = Math.max(960, Math.round(inst.w) + 600), h = Math.max(360, Math.round(inst.h) + 480);
        const frame = doc.add({ id: `parity-frame-${id}`, type: 'frame', name: 'Parity', parentId: null, x: 0, y: 0, w, h, fills: fill ? [{ type: 'solid', color: fill, opacity: 1, visible: true }] : [], clip: true, component: false, visible: true, opacity: 1 });
        inst.parentId = frame.id; inst.x = Math.round((w - inst.w) / 2); inst.y = Math.round((h - inst.h) / 2); doc.refresh(); doc.touch(inst); // rebuilds the child index, as instantiate does
    }), [id, fill]);
    await settle(page, 4);
}
