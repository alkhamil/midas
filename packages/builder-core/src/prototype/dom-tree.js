// DOM descriptor (pure). `toDomTree` turns one top-level frame into a tree of element descriptors that a runtime mounts as real DOM.
// Frames with auto layout are flex containers, their absolutely positioned children and everything in a plain frame are placed at
// their x and y. A Button instance (a component bound to the Button template) is the same `<button>` the codegen exports, styled by the
// codegen stylesheet, so Play and export agree.
//
// Geometry and fills come from the shared modules (geometry/shapes.js, geometry/fills.js), the same ones the canvas and the SVG export
// read. A layer's fill, border radius and shadows are CSS. Outlines the CSS cannot draw (an arc, a line, a vector path, a stroke that is
// centred on the outline, a dash) are an `html` string of SVG, placed in the element.
//
// Anything the DOM does not draw is listed in `unsupported`, never drawn silently: a boolean group with no stored result, masks inside an
// auto layout, image fills on vector layers and effects with no DOM form (glass).
import { TEMPLATES, variableProps } from '../behavior-engine/registry.js';
import { cssVarOf, THEME_COLLECTION } from '../behavior-engine/tokens.js';
import { emptySlotFloor, slotHolderLayout } from '../behavior-engine/content-slots.js';
import { glyphFillRuleAttr, glyphPathD } from '../behavior-engine/glyphs.js';
import { resolveMode } from '../behavior-engine/modes.js';
import { isBoxSlot } from '../behavior-engine/selection.js';
import { resolveProps } from '../behavior-engine/instance-props.js';
import { countOf } from '../behavior-engine/box-count.js';
import { ratioShare } from '../behavior-engine/ratio.js';
import { WINDOW_MAX, clampPage } from '../behavior-engine/box-window.js';
import { previewOf } from '../behavior-engine/preview.js';
import { overrideStyleOf } from './node-overrides.js';
import { componentNameOf, generateComponent, loopAnimation, pulseAnimation, scaleAnimation, SPIN_ANIMATION, spinAnimation } from '../behavior-engine/codegen.js';
import { controlOf, iconDefOn, placementsOfDef, primarySlotOf, slotDefsOf, swapDefsOf } from '../behavior-engine/anatomy.js';
import { flexOf, flowSizing, rootLayoutOf, instanceLayoutOf, labelLayoutOf, overlapMarginOf, rootClassWidth } from '../behavior-engine/layout.js';
import { labelEntryOf } from '../behavior-engine/layers.js';
import { attrOfProp, dismissKeyOf, elementTagOf, maskedOn, localAttrOf, maskUnlessOf, multilineOf, pressAttrsOf, groupPressAttrsOf, popupAttrsOf, popupPlacementOf, ariaCheckedOf, canvasPartsOf, conditionHolds, fieldStyleOf, fieldWritersOf, placeholderPartOf, stateAttributesOf, stateOn, toggleOf } from '../behavior-engine/display.js';
import { arcActive, cornerRadii, hasRadii, strokeDashArray, strokeIsOn, strokeMiterLimit, strokeSideWidths, strokeSidesUniform, svgShapeEl, svgStrokeAttrs } from '../geometry/shapes.js';
import { strokeAreaSourceOf, svgStrokeExtra } from '../geometry/stroke-area.js';
import { cssBackgroundOf, displayFills, getFills, hasVideoFill, imageFillCss, imageFillStyleOf, imageSvgLayer, isGradientFill, patternLonghands, topColorOf, topOpacityOf, videoObjectFit, videoObjectPosition, videoPosterOf } from '../geometry/fills.js';
import { colorWithAlpha, escapeAttr, shadowCss, svgNumber } from '../geometry/format.js';
import { strokeWithPaintLayer } from '../geometry/paint-layer.js';
import { layoutOrder, ownSizingOf } from '../geometry/autolayout.js';

/**
 * @typedef {{ tag: string, nodeId?: string, attrs: Record<string, string | boolean>, style: Record<string, string>, text?: string, html?: string, children: Element[] }} Element
 */

/** Layer kinds the DOM draws. A mask is not drawn: it clips the layers above it. */
const DRAWN = ['frame', 'group', 'rect', 'ellipse', 'text', 'line', 'path', 'image'];
/** Kinds whose outline is drawn as an SVG path, not a CSS box. */
const VECTOR = ['line', 'path'];

/**
 * The tree for one top-level frame.
 * @param {{ pages?: { id: string, name: string, nodes?: any[] }[], variables?: any, }} doc the document data
 * @param {string} frameId
 * @returns {{ root: Element | null, styles: string | null, unsupported: { nodeId: string, type: string }[], problems: any[] }}
 */
export function toDomTree(doc, frameId, { responsive = false } = {}) {
    const pages = doc.pages || [];
    const rawNodes = pages.flatMap(p => p.nodes || []);
    // A stroke paint that is not a colour (a gradient, a pattern, a picture) is a layer clipped by the stroke's area path (an angular or a diamond gradient is a raster Play paints).
    const rawById = new Map(rawNodes.map(n => [n.id, n]));
    const nodes = rawNodes.map(n => strokeWithPaintLayer(n, `midas-sp-${String(n.id).replace(/[^A-Za-z0-9_-]/g, '_')}`, doc.assets || {}, id => rawById.get(id), { raster: true }) ?? n);
    const byId = new Map(nodes.map(n => [n.id, n]));
    const frame = byId.get(frameId);
    const parent = frame?.parentId ? byId.get(frame.parentId) : null;
    if (!frame || !(frame.type === 'frame' && (!frame.parentId || parent?.isSection))) throw new Error(`"${frameId}" is not a top-level frame`);
    const pageVarModes = pages.find(p => (p.nodes || []).some(x => x.id === frame.id))?.varModes;
    // The children of each layer, indexed once: searching every layer of the document for each layer made a frame cost the square of its size.
    const kids = new Map();
    for (const n of nodes) {
        if (n.parentId == null) continue;
        const list = kids.get(n.parentId);
        if (list) list.push(n);
        else kids.set(n.parentId, [n]);
    }
    const scope = { byId, assets: doc.assets || {}, variables: doc.variables || {}, pageVarModes, responsive, unsupported: [], problems: [], styles: new Map(), childrenOf: id => kids.get(id) ?? [] };
    const root = renderNode(frame, null, scope);
    if (!root) return { root: null, styles: null, unsupported: scope.unsupported, problems: scope.problems };
    const styles = [...scope.styles.values()].join('\n');
    return { root, styles: styles || null, unsupported: scope.unsupported, problems: scope.problems };
}

/**
 * One node as an element, or null when it is hidden or cannot be drawn (then its reason is recorded).
 * @param {any} n
 * @param {any} parent
 * @param {any} scope
 * @returns {Element | null}
 * @param {boolean} [icon] true inside a managed icon slot: bound vector paint resolves through the slot colour
 */
/** The instance's copy of a canvas part (a layer marked `behavior.part`), or undefined. */
function partLayerOf(n, id, scope) {
    const below = pid => scope.childrenOf(pid).flatMap(c => [c, ...below(c.id)]);
    return below(n.id).find(c => c.behavior?.part === id);
}

/** The element a canvas part draws, from its node: none when the part is hidden or the instance has no copy of it. The element carries the template part class, so the part rules the export writes (a spinner's colour and size) apply in Play the same way. */
function partElement(n, id, scope, cls) {
    const layer = partLayerOf(n, id, scope);
    const el = layer ? renderNode(layer, n, scope, false) : null;
    if (el && cls) el.attrs = { ...el.attrs, class: [el.attrs?.class, cls].filter(Boolean).join(' ') };
    return el;
}

function renderNode(n, parent, scope, icon = false) {
    if (n.visible === false) return null;
    const template = templateOf(n, scope);
    if (template === undefined) return null;
    if (template) return renderTemplate(n, template, parent, scope);
    // A boolean group draws its stored result, the path the canvas computed; its operands are not drawn. Without a result there is nothing.
    if (n.booleanOp && !(n.type === 'path' && (n.points?.length || n.contours?.length))) {
        scope.unsupported.push({ nodeId: n.id, type: 'boolean' });
        return null;
    }
    // A mask is not drawn: the box it sits in clips the layers above it (see renderChildren).
    if (n.isMask) return null;
    if (!DRAWN.includes(n.type)) {
        scope.unsupported.push({ nodeId: n.id, type: n.type });
        return null;
    }
    const base = { ...placement(n, parent, scope.responsive), ...opacityOf(n) };
    if (n.type === 'text') {
        // A managed text layer of an instance is drawn as the export draws it: it carries its slot's class, and its bound typography is the
        // stylesheet's (the class rule reads the variable), not the size the node kept from its master.
        const owner = n.behavior?.slot !== undefined ? owningTemplateOf(n, scope) : null;
        const slotClass = owner ? `${owner.id}-${n.behavior.slot}` : null;
        const style = { ...base, ...textStyle(n), ...effectStyle(n, scope, true) };
        if (slotClass && n.vars?.typography !== undefined) for (const key of ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing']) delete style[key];
        // A text a press recolours on hover (the expand control), or whose colour token a persistent state swaps (a selected page number's label), takes its colour from the stylesheet too: an inline colour would win over the hover rule and outlive the state.
        if (owner && ((owner.press ?? []).some(p => p.glyph === n.behavior.slot && p.hoverFill !== undefined) || Object.values(owner.previewStates ?? {}).some(over => owner.display[n.behavior.slot]?.fill in over) || Object.values(owner.persistentStates ?? {}).some(def => owner.display[n.behavior.slot]?.fill in (def.tokens ?? {})))) delete style.color;
        if (owner && n.behavior?.slot !== undefined && (owner.slots ?? []).some(s => s.overflow?.layer === n.behavior.slot)) return overflowElement(n, scope, owner, style);
        const element = textElement(n, style);
        // The text a box's selection writes (a Select's trigger): Play finds it by this attribute (mirror.js).
        const mirrored = owningTemplateOf(n, scope)?.slots?.some(s => s.mirror === n.name);
        const attrs = { ...(mirrored ? { 'data-mirror-to': '' } : {}), ...(slotClass ? { class: slotClass } : {}) };
        return Object.keys(attrs).length ? { ...element, attrs: { ...element.attrs, ...attrs } } : element;
    }
    if (VECTOR.includes(n.type) || arcActive(n)) {
        // The outline is an SVG placed at the box's corner: the box must be positioned, or the SVG lands on an ancestor's corner.
        return { tag: 'div', nodeId: n.id, attrs: {}, style: { ...base, position: base.position ?? 'relative', ...effectStyle(n, scope, true) }, html: vectorMarkup(n, scope, icon), children: [] };
    }
    const style = { ...base, ...fillStyle(n, scope), ...radiusStyle(n), ...effectStyle(n, scope, false) };
    if (n.type === 'ellipse') style.borderRadius = '50%';
    if (n.type === 'frame' || n.type === 'group') style.position = style.position ?? 'relative';
    const children = renderChildren(n, scope, icon);
    const video = videoElement(n, scope, {});
    if (video) {
        video.style = { position: 'absolute', inset: '0', objectFit: video.style.objectFit, objectPosition: video.style.objectPosition, width: '100%', height: '100%', borderRadius: style.borderRadius || 'inherit' };
        style.position = style.position ?? 'relative';
        style.overflow = style.overflow ?? 'hidden';
        children.unshift(video);
    }
    if (n.type === 'frame') {
        // The flow is the children that are not absolutely positioned: a space-between with one of them starts it, as the canvas does.
        const flowCount = children.filter(c => c.style.position !== 'absolute').length;
        if (isAutoLayout(n)) Object.assign(style, flexOf(n, flowCount));
        // A negative gap: each flow child after the first takes it as a margin (see overlapMarginOf).
        const overlap = isAutoLayout(n) ? overlapMarginOf(n) : null;
        if (overlap) children.filter(c => c.style.position !== 'absolute').slice(1).forEach(c => Object.assign(c.style, overlap));
        Object.assign(style, overflowOf(n));
    }
    if (n.type === 'group' && n.clip) style.overflow = 'hidden';
    const outline = frameOutlineOf(n);
    if (outline !== undefined) {
        style.outline = outline;
        style.outlineOffset = '0px';
    }
    // A uniform outside stroke is an outline, which the frame's own clip does not cut; any other stroke is an overlay (see strokeOverlayEl).
    const overlayEl = outline === undefined ? strokeOverlayEl(n) : null;
    if (n.type === 'frame' && overlayEl) {
        // A frame's stroke is drawn above its fill and its content, as on the canvas, and takes no clicks.
        children.push(overlayEl);
    }
    const html = n.type !== 'frame' ? strokeOverlay(n, false) : undefined;
    if (html !== undefined) style.position = style.position ?? 'relative';
    // An anatomy frame a toggleState press names (a Select's trigger) is pressable by its group key, as a managed glyph is by its slot.
    const owner = n.behavior?.group !== undefined ? owningTemplateOf(n, scope) : null;
    return { tag: 'div', nodeId: n.id, attrs: owner ? groupPressAttrsOf(owner, n.behavior.group) : {}, style, ...(html !== undefined ? { html } : {}), children };
}

/**
 * The rendered children of a box, in stored order. A visible mask clips every sibling above it, until the next mask, as the canvas
 * does. The clip is a CSS inset or ellipse on the sibling's box; a mask that is not an unrotated rectangle or ellipse, or a sibling
 * that is rotated, has no such clip and is reported.
 * @param {any} n
 * @param {any} scope
 * @returns {any[]}
 * @param {boolean} [icon] true inside a managed icon slot (see renderNode)
 */
/** A windowed box's attributes (a Pagination's page list): the window's inputs, for Play's re-labelling on a click, and the class of the items' labels (window.js). */
function windowAttrsOf(slot, props) {
    const item = TEMPLATES.get(slot.seed?.[0]?.template);
    return { 'data-window-max': WINDOW_MAX, 'data-window-total': countOf(props[slot.count]), 'data-window-page': clampPage(props[slot.count], props[slot.window.page]), 'data-window-label': `${item.id}-${item.primarySlot}` };
}
/** A mirrored box (a Select's options): the class of the label each item shows, which mirror.js reads on a click. */
function mirrorAttrsOf(slot) {
    const item = TEMPLATES.get(slot.seed?.[0]?.template);
    return { 'data-mirror-label': `${item.id}-${item.primarySlot}` };
}
/** The items of a windowed box, each with its index in the box. */
const indexed = kids => kids.map((k, i) => (k?.attrs ? { ...k, attrs: { ...k.attrs, 'data-window-index': i } } : k));
function renderChildren(n, scope, icon = false) {
    const out = [];
    const auto = n.type === 'frame' && isAutoLayout(n);
    // The flow order of an auto layout's children is the canvas's (a Figma import stores them back to front); the DOM order is the paint
    // order, so a flow position is a CSS `order` and the paint order is reversed when the frame paints its first child on top.
    const stored = scope.childrenOf(n.id);
    const flowPosition = new Map(layoutOrder(n, stored).filter(c => c.layoutPositioning !== 'absolute' && c.visible !== false).map((c, i) => [c.id, i]));
    // Which mask clips each sibling: the canvas reads a flipped frame's children back to front, and a visible mask clips every sibling
    // after it in that reading. A mask is not in the flow, so it sits at its stored place even in an auto layout.
    const maskFor = new Map();
    let active = null;
    for (const c of n.layoutFlip ? [...stored].reverse() : stored) {
        if (c.isMask && c.visible !== false) active = c;
        else maskFor.set(c.id, active);
    }
    for (const c of stored) {
        if (c.isMask) continue;
        const el = renderNode(c, n, scope, icon);
        if (!el) continue;
        const mask = maskFor.get(c.id);
        if (mask) {
            const clip = maskClipOf(mask, c);
            if (clip) el.style.clipPath = clip;
            else if (!mask.rotation && !c.rotation) Object.assign(el.style, maskImageOf(mask, c, scope));
            else scope.unsupported.push({ nodeId: mask.id, type: 'mask on a rotated layer' });
        }
        if (auto && flowPosition.has(c.id)) el.style.order = String(flowPosition.get(c.id));
        out.push(el);
    }
    return auto && n.layoutReverseZ ? out.reverse() : out;
}

/**
 * The CSS clip-path of a sibling by a mask: the mask's box, relative to the sibling's box. Null when the mask is not an unrotated
 * rectangle or ellipse (an arc is not one), or the sibling is rotated (its clip would turn with it).
 * @param {any} mask
 * @param {any} child
 * @returns {string | null}
 */
function maskClipOf(mask, child) {
    if (mask.rotation || child.rotation || arcActive(mask)) return null;
    if (mask.type !== 'rect' && mask.type !== 'ellipse') return null;
    const left = mask.x - child.x, top = mask.y - child.y;
    if (mask.type === 'ellipse') return `ellipse(${svgNumber(mask.w / 2)}px ${svgNumber(mask.h / 2)}px at ${svgNumber(left + mask.w / 2)}px ${svgNumber(top + mask.h / 2)}px)`;
    const right = child.w - left - mask.w, bottom = child.h - top - mask.h;
    const radii = cornerRadii(mask).map(r => `${svgNumber(r)}px`).join(' ');
    return `inset(${svgNumber(top)}px ${svgNumber(right)}px ${svgNumber(bottom)}px ${svgNumber(left)}px round ${radii})`;
}

/**
 * A mask that is not a plain rectangle or ellipse, as a CSS mask image over the layer's own box: its shapes (a path, a group, or the
 * children of a frame) drawn in black, at the place they hold in the frame. The layer shows only where the mask is.
 * @param {any} mask
 * @param {any} child
 * @param {any} scope
 * @returns {Record<string, string>}
 */
function maskImageOf(mask, child, scope) {
    const shape = (n, dx, dy) => {
        if (n.type === 'frame' || n.type === 'group') return scope.childrenOf(n.id).filter(k => !k.isMask && k.visible !== false).map(k => shape(k, dx + k.x, dy + k.y)).join('');
        return `<g transform="translate(${svgNumber(dx)} ${svgNumber(dy)})">${svgShapeEl(n, svgNumber, 'fill="#000"')}</g>`;
    };
    const box = `width="${svgNumber(child.w)}" height="${svgNumber(child.h)}" viewBox="0 0 ${svgNumber(child.w)} ${svgNumber(child.h)}"`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" ${box}>${shape(mask, mask.x - child.x, mask.y - child.y)}</svg>`;
    return { maskImage: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`, maskSize: '100% 100%', maskRepeat: 'no-repeat' };
}

/**
 * The Button-style template a node is bound to, when it is an instance of a bound master: the template, or null for a plain node.
 * undefined when the binding cannot be drawn (the reason is in scope.problems).
 * @param {any} n
 * @param {any} scope
 */
/** The template of the instance a layer sits in: the nearest instance above it (the layer itself when it is one), or null. */
function owningTemplateOf(n, scope) {
    for (let cur = n; cur; cur = scope.byId.get(cur.parentId)) if (cur.isInstance) return templateOf(cur, scope);
    return null;
}

function templateOf(n, scope) {
    if (!n.isInstance) return null;
    const master = scope.byId.get(n.sourceId);
    const binding = master?.behavior;
    if (!binding || !('templateId' in binding)) return null;
    const template = TEMPLATES.get(binding.templateId);
    if (!template) return null;
    if (!scope.styles.has(template.id)) {
        const name = componentNameOf(template);
        const generated = generateComponent(template, binding, scope.variables, name, master, scope.childrenOf, { themes: true });
        if (!generated.files) {
            scope.problems.push(...generated.problems.map(p => ({ ...p, nodeId: n.id })));
            return undefined;
        }
        scope.styles.set(template.id, generated.files[`${name}.css`]);
    }
    return template;
}

/**
 * The svg of a line layer redrawn to span its box: `html` is the markup the generic node drawing made (one path with the stroke's attributes). A horizontal rule is as wide as
 * its box and as tall as its stroke, a vertical one the reverse, with the stroke centred on the box's zero-size axis.
 * @param {string} html
 * @param {'horizontal' | 'vertical'} axis
 * @returns {string}
 */
function lineSvg(html, axis) {
    const attrs = /<path d="[^"]*" ([^>]*?)\s*\/>/.exec(html)?.[1] ?? '';
    const thick = Number(/stroke-width="([^"]*)"/.exec(attrs)?.[1] ?? 1), half = thick / 2;
    const frame = 'position:absolute;display:block;overflow:visible';
    return axis === 'horizontal'
        ? `<svg width="100%" height="${thick}" overflow="visible" style="${frame};left:0;top:${-half}px"><line x1="0" y1="${half}" x2="100%" y2="${half}" ${attrs} /></svg>`
        : `<svg width="${thick}" height="100%" overflow="visible" style="${frame};top:0;left:${-half}px"><line x1="${half}" y1="0" x2="${half}" y2="100%" ${attrs} /></svg>`;
}

/**
 * A template instance: the element the codegen exports, with its mode attributes, its disabled state and its anatomy in order.
 * The order is the schema order, as the codegen writes it; the planner keeps the stored children at the visual positions
 * it means, so Play draws what the canvas draws (a flipped root reads its stored children back to front).
 * @param {any} n
 * @param {any} template
 * @param {any} parent
 * @param {any} scope
 * @returns {Element}
 */
function renderTemplate(n, template, parent, scope) {
    const master = scope.byId.get(n.sourceId);
    const binding = master.behavior;
    const control = controlOf(template);
    const attrs = { ...template.element.attrs, class: template.id };
    let tag = template.element.tag;
    if (template.interaction?.wave) attrs['data-wave'] = '';
    for (const [dim] of variableProps(template)) {
        const collection = (scope.variables.collections || []).find(c => c.id === binding.variables[dim]);
        attrs[`data-${dim}`] = collection ? resolveMode(collection, n, scope.byId, scope.pageVarModes) ?? '' : '';
        // The element's tag may follow a mode (a Title's level): the mode's name picks it, never its id.
        if (template.element.tagBy?.prop === dim) tag = elementTagOf(template, collection?.modes.find(m => m.id === attrs[`data-${dim}`])?.name);
    }
    // The theme: the instance's mode of the theme collection (its own, its parents', the page's), which the stylesheet's `[data-theme]` rules follow.
    const themeCollection = (scope.variables.collections || []).find(c => c.name === THEME_COLLECTION && (c.modes?.length ?? 0) > 1);
    if (themeCollection) attrs['data-theme'] = resolveMode(themeCollection, n, scope.byId, scope.pageVarModes) ?? '';
    const props = resolveProps(template, n.behavior?.props ?? {});
    // The layout, gap and width props reach the stylesheet's rules as the export gives them: a data attribute and custom properties on the root.
    const fields = fieldStyleOf(template, props, scope.assets);
    // The root's own picture is the instance layer's fill, as on the canvas: a crop, rotation or adjustment is the SVG layer every surface reads,
    // and a plain picture carries its own fit, so a mode the designer set on the layer shows in Play too.
    const rootBox = n.w > 0 && n.h > 0 ? { w: n.w, h: n.h } : undefined;
    if (fields.style.backgroundImage || getFills(n).some(f => f.type === 'pattern' && f.visible !== false)) {
        const rootTop = getFills(n).find(f => (f.type === 'image' || f.type === 'pattern') && f.visible !== false);
        const rootSvg = rootTop?.type === 'pattern' ? patternLonghands(rootTop, scope.assets, id => scope.byId.get(id), rootBox) : rootTop && imageSvgLayer(rootTop, scope.assets);
        if (rootSvg) Object.assign(fields.style, { backgroundImage: rootSvg.image, backgroundSize: rootSvg.size, backgroundPosition: rootSvg.position, backgroundRepeat: rootSvg.repeat });
        else if (rootTop?.type === 'image') { const plain = imageFillCss(rootTop, scope.assets); if (plain) Object.assign(fields.style, plain); }
    }
    // A gradient on top paints over whatever the class draws (a picture or the main fill): the inline background is the
    // instance layer's own list, the same layers the canvas stacks, so an instance that differs from its main still draws itself.
    if (getFills(n).some(f => isGradientFill(f) && f.visible !== false)) {
        const { background, blend } = cssBackgroundOf(displayFills(n), scope.assets, id => scope.byId.get(id), rootBox);
        if (background) fields.style.background = background;
        if (blend) fields.style.backgroundBlendMode = blend;
    }
    Object.assign(attrs, fields.attrs);
    // A ratio layer (a Slider's fill, a Progress bar) is a share of its rail: the root carries the share the stylesheet's rule takes of the rail's width, and says it is a range.
    if (template.ratio) {
        const r = template.ratio;
        for (const l of r.layers) fields.style[`--${template.id}-ratio-${l.layer}`] = String(ratioShare({ from: l.fromIf !== undefined && props[l.fromIf] === true ? props[l.from] : props[r.min], to: props[l.to], min: props[r.min], max: props[r.max] }));
        if (r.double && props[r.double] === true) attrs[`data-${r.double.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`)}`] = true;
    }
    // A persistent state the stylesheet selects as an attribute is drawn from its prop, as the export writes it.
    for (const { attr, prop } of stateAttributesOf(template)) if (props[prop] === true) attrs[attr] = true;
    // A derived state (Tab's card-active: card and active) is an attribute too; a click in Play keeps it in step (applyToggle reads data-derived).
    const attrOfProp = prop => stateAttributesOf(template).find(a => a.prop === prop)?.attr;
    const derivedRules = stateAttributesOf(template).flatMap(({ attr, prop }) => {
        const needs = (template.props[prop]?.derived?.when?.all ?? []).map(c => (c.is === true ? attrOfProp(c.prop) : undefined));
        return needs.length && needs.every(Boolean) ? [`${attr}:${needs.join(',')}`] : [];
    });
    if (derivedRules.length) attrs['data-derived'] = derivedRules.join(';');
    // A toggle control: the root says what a click changes (Play needs no template for it) and its aria-checked.
    const toggle = toggleOf(template);
    if (toggle) Object.assign(attrs, { 'data-toggle': toggle.attr, ...(toggle.slide ? { 'data-toggle-slide': `${template.id}-${toggle.slide}` } : {}), ...(toggle.glideFill ? { 'data-toggle-glide-fill': true } : {}), ...(toggle.clearsAttr ? { 'data-toggle-clears': toggle.clearsAttr } : {}), ...(toggle.once ? { 'data-toggle-once': true } : {}), ...(toggle.exclusive && isBoxSlot(scope.byId.get(n.parentId)) ? { 'data-toggle-exclusive': true, 'data-toggle-group': n.sourceId } : {}),'data-toggle-aria': toggle.aria, [`aria-${toggle.aria}`]: ariaCheckedOf(template, props) });
    // A template with pressable glyphs marks its root, so a click finds the control it acts on (see press.js).
    // A template with an exit motion plays it when its overlay is closed (Play's renderOverlays reads this).
    if (template.motion?.exit) attrs['data-exit'] = '';
    if (template.press?.length || template.popups?.length || (template.slots ?? []).some(s => s.overflow)) attrs['data-press-root'] = '';
    // A prop flagged `dataAttr` is the root's own data attribute in Play (the date a calendar cell stands for, the number of a time option), while it holds something.
    for (const [name, def] of Object.entries(template.props)) if (def.dataAttr === true && props[name] !== '' && props[name] != null) attrs[`data-${name.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`)}`] = String(props[name]);
    // A toggleState press may start on (a prop) and may turn its siblings' state off (a prop): the root says both (see applyPress).
    for (const entry of template.press ?? []) {
        if (entry.toggleState === undefined) continue;
        if (entry.initial !== undefined && props[entry.initial] === true) attrs[localAttrOf(entry.toggleState)] = true;
        if (entry.exclusive !== undefined && props[entry.exclusive] === true) attrs['data-press-exclusive'] = localAttrOf(entry.toggleState);
    }
    // A slider: the root says the scale, the values and the classes of its four layers, and is focusable (slider-play.js).
    if (template.slider) {
        const sl = template.slider, st = template.slider.parts.map(p => `${template.id}-${p}`);
        Object.assign(attrs, { 'data-slider': '', 'data-slider-min': String(props[sl.min]), 'data-slider-max': String(props[sl.max]), 'data-slider-step': String(props[sl.step]), 'data-slider-value': String(props[sl.value]), 'data-slider-start': String(props[sl.start]), 'data-slider-parts': st.join(','), 'aria-valuemin': String(props[sl.min]), 'aria-valuemax': String(props[sl.max]), 'aria-valuenow': String(props[sl.value]) });
        if (props[sl.range] === true) attrs['data-slider-range'] = '';
        if (!attrs.disabled) attrs.tabindex = '0';
    }
    // A picker's trigger text (the class Play writes the chosen date and time into), and a time panel's columns and actions (time-play.js).
    if (template.dateField) attrs['data-date-text'] = `${template.id}-${template.dateField.text}`;
    if (template.timePanel) Object.assign(attrs, { 'data-time-cols': template.timePanel.columns.map(c => `${template.id}-${c}`).join(','), 'data-time-actions': `${template.id}-${template.timePanel.actions}` });
    // A calendar: the root says the date it shows and the classes Play finds its title and weekday row by; its rows and cells are marked by their own templates (calendar-play.js).
    if (template.calendar) {
        const cal = template.calendar;
        Object.assign(attrs, { 'data-cal-type': String(props[cal.type]), 'data-cal-year': String(props[cal.year]), 'data-cal-month': String(props[cal.month]), 'data-cal-value': String(props[cal.value] ?? ''), 'data-cal-end': String(props[cal.end] ?? ''), ...(props[cal.range] === true ? { 'data-cal-range': '' } : {}), ...(props[cal.maxDays] != null ? { 'data-cal-max-days': String(props[cal.maxDays]) } : {}), 'data-cal-today': String(props[cal.today] ?? ''), 'data-cal-min': String(props[cal.min] ?? ''), 'data-cal-max': String(props[cal.max] ?? ''), tabindex: '0', 'data-cal-title': `${template.id}-${cal.titleSlot}`, 'data-cal-weekdays': `${template.id}-${cal.weekdaysSlot}` });
    }
    // A popup placed by a prop: the root says where (the stylesheet places the box; `auto` is measured by popup.js).
    const popupPlace = popupPlacementOf(template);
    if (popupPlace) attrs['data-popup-placement'] = String(props[popupPlace.prop]);
    // A dismiss key the prop turns on: Play dismisses this root on that key (see dismissByKey).
    const dismissKey = dismissKeyOf(template);
    if (dismissKey && props[dismissKey.prop] === true) attrs[dismissKey.attr] = dismissKey.key;
    if (!control && template.element.disabledState !== undefined && stateOn(template, template.element.disabledState, props)) Object.assign(attrs, { disabled: true, 'aria-disabled': 'true', tabindex: '-1' });
    // A layer that blocks its click (a loading Button) stays enabled, but its clicks fire nothing (see isDisabledTarget).
    if (template.element.blockClickProps.some(prop => props[prop] === true)) attrs['data-blocked'] = true;
    const children = [];
    // The label's layer and its parent, for the label's own width and alignment (see layout.js).
    const labelEntry = labelEntryOf(n.id, scope.childrenOf, n, primarySlotOf(template));
    // Every layer below the instance, for the slots a container holds (an affix text can sit inside one).
    const below = id => scope.childrenOf(id).flatMap(c => [c, ...below(c.id)]);
    // A content slot's element (class <template>-<slot>) around the layers the instance holds; none unless the slot has layers or showEmpty. Its layer may
    // sit in a container (the slot's parent), so it is found below the instance.
    function contentNodeOf(slot) {
        const layer = below(n.id).find(c => c.propBind?.slot === slot.id);
        if (!layer || layer.visible === false) return null;
        const held = scope.childrenOf(layer.id).some(c => c.visible !== false);
        // An empty slot the template requires is not drawn; Play says what is missing, so the component is not silently without its content.
        if (!held && slot.showEmpty !== true) return slot.required === true ? { tag: 'div', attrs: { class: 'midas-play-warning', role: 'status' }, style: {}, text: `${template.name}: fill the ${slot.name} slot`, children: [] } : null;
        const kids = [];
        if (held) kids.push(...renderChildren(layer, scope));
        // An empty hug slot keeps the canvas's floor (emptySlotFloor), as the export's :empty rule does.
        const floorH = kids.length || slotHolderLayout(template, slot) !== 'vertical' ? null : emptySlotFloor(layer, 'h', layer.layoutSizingV ?? 'hug', 0);
        const style = floorH === null ? {} : { minHeight: `${floorH}px` };
        return { tag: 'div', nodeId: layer.id, attrs: { class: `${template.id}-${slot.id}` }, style, children: kids };
    }
    // The frame parts (the Button's spinner) sit before the text, as the master draws them; a template with no text slot draws them after its slots (as the export does).
    let framePartsDrawn = false;
    const drawFrameParts = out => {
        framePartsDrawn = true;
        for (const part of canvasPartsOf(template)) {
            if (part.kind !== 'frame' || part.parent) continue;
            const el = partElement(n, part.id, scope, `${template.id}-${part.id}`);
            if (!el) continue;
            if (part.spin) el.style.animation = SPIN_ANIMATION;
            if (part.pulse) el.style.animation = pulseAnimation(part.pulse.delayMs);
            if (part.scale) el.style.animation = scaleAnimation(part.scale.delayMs);
            if (part.loop && (part.loop.when === undefined || conditionHolds(part.loop.when, props))) el.style.animation = loopAnimation(template.id, part.id, part.loop);
            out.push(el);
        }
    };
    const emitSlot = (slot, out) => {
        if (slot.kind === 'text' || slot.kind === 'control') {
            const isControl = control && control.slot === slot.id;
            // A control slot is an input holding the value prop; the canvas keeps the text layer (see renderNode).
            const style = labelLayoutOf(labelEntry?.node, labelEntry?.parent ?? n);
            if (isControl) {
                // The input is a transparent text layer over the label node: the placeholder shown is the placeholder part's node text.
                const placeholder = partLayerOf(n, 'placeholder', scope);
                // The value is the text the value layer holds (the canvas is the source); a masked control's layer holds bullets, so its value is the prop's.
                const valueText = !maskedOn(template, props) && typeof labelEntry?.node?.text === 'string' ? labelEntry.node.text : String(props[control.value] ?? '');
                // The value wins: with a value the placeholder is not shown, whatever its layer says (control.hidePlaceholderWhenFilled).
                // A read-only input shows its value, never the placeholder, even while the value is empty.
                const outranked = placeholderPartOf(template) !== undefined && (valueText !== '' || (control.readonly && props[control.readonly] === true));
                const showsPlaceholder = !!placeholder && placeholder.visible !== false && !outranked;
                // The input is the one box of the value or the placeholder that shows: while the value is empty and the placeholder shows, the
                // input is the placeholder's box (its node id is the placeholder's), otherwise the value layer's. Its size is the canvas's.
                const covered = showsPlaceholder && valueText === '' ? placeholder : labelEntry?.node;
                const inputAttrs = { class: `${template.id}-${slot.id}`, value: valueText, 'data-node-id': covered?.id, 'data-role': 'value' };
                if (showsPlaceholder && String(placeholder.text ?? '') !== '') inputAttrs.placeholder = String(placeholder.text);
                Object.assign(style, labelLayoutOf(covered, covered === placeholder ? n : labelEntry?.parent ?? n));
                // A hugging width is the text's (field-sizing), so it follows the value as it is typed; a fixed one is the layer's.
                if (covered && covered.layoutSizingH === 'fixed') style.width = `${covered.w}px`;
                style.fieldSizing = 'content';
                if (covered && covered.layoutSizingV !== 'fill') style.height = `${covered.h}px`;
                if (control.readonly && props[control.readonly] === true) inputAttrs.readOnly = true;
                if (control.maxlength && props[control.maxlength] != null) inputAttrs.maxLength = String(props[control.maxlength]);
                if (control.minlength && props[control.minlength] != null) inputAttrs.minLength = String(props[control.minlength]);
                if (template.element.disabledState !== undefined && stateOn(template, template.element.disabledState, props)) inputAttrs.disabled = true;
                // A numeric control carries its limits for a press on its arrows (see press.js).
                if (control.number) for (const [field, prop] of Object.entries(control.number)) if (props[prop] != null) inputAttrs[`data-num-${field}`] = String(props[prop]);
                // The last committed value, which a blur restores when the typed text is not a number (see blurNumber).
                if (control.number) inputAttrs['data-committed'] = valueText;
                // A masked input is a password field until the state that unmasks it holds; it says which root attribute that is, so a click can retype it.
                // The unmasking state is a boolean prop or a local interaction state of the template.
                const mask = control.maskUnless && (control.maskWhen === undefined || conditionHolds(control.maskWhen, props)) ? maskUnlessOf(template) : null;
                if (mask) Object.assign(inputAttrs, mask.kind === 'local'
                    ? { type: 'password', 'data-mask-unless': localAttrOf(mask.name) }
                    : { type: props[mask.name] === true ? 'text' : 'password', 'data-mask-unless': attrOfProp(template, mask.name) });
                if (multilineOf(template, props)) {
                    // A multiline control is a textarea that wraps in the width the box leaves and hugs its height (field-sizing); its text is its value, not an attribute.
                    const { value, ...rest } = inputAttrs;
                    const { height, minHeight, ...wrapped } = style;
                    out.push({ tag: 'textarea', attrs: { ...rest, rows: String(props[control.multiline.rows]) }, style: wrapped, text: value, children: [] });
                }
                else out.push({ tag: 'input', attrs: inputAttrs, style, children: [] });
            }
            else {
                drawFrameParts(out);
                if (slot.optional || typeof slot.defaultText === 'string') {
                    // An optional text slot (an affix), or a static one (a Card's body line, no prop behind it) is drawn from its own layer, as the canvas draws it: shown while the layer is, with the text it holds.
                    // The layer is the slot's by its marker, or by its master layer's name (a layer renamed on the canvas keeps its slot).
                    const layer = below(n.id).find(c => c.type === 'text' && (c.behavior?.slot === slot.id || (c.name === slot.id && !c.behavior?.slot) || scope.byId.get(c.sourceId)?.name === slot.id));
                    const el = layer && layer.visible !== false ? renderNode(layer, scope.byId.get(layer.parentId) ?? n, scope, false) : null;
                    // The counter is the text of its own layer, marked so Play can update it as the value is typed.
                    if (el) out.push(slot.text?.counter ? { ...el, attrs: { ...el.attrs, 'data-role': 'count' } } : el);
                }
                else {
                    // The canvas layer is the text's source: the label is the layer labelEntryOf finds, and what it holds is what Play draws. A template with no such layer falls back to the prop.
                    const primary = slot.id === primarySlotOf(template);
                    const held = primary ? labelEntry?.node?.text : undefined;
                    out.push({ tag: 'span', nodeId: primary ? labelEntry?.node?.id : undefined, attrs: { class: `${template.id}-${slot.id}` }, style, text: typeof held === 'string' ? held : String(props[slot.id] ?? ''), children: [] });
                }
            }
        }
        else if (slot.kind === 'frame') emitContainer(slot, out);
        else if (slot.kind === 'glyph') {
            // A glyph is drawn from its definition (the export's markup), always; the stylesheet shows it while the root's state attribute is on.
            // The element is the canvas glyph layer's (found under the instance, in a container or not), so Play and the canvas map one to one.
            const findLayer = id => { for (const c of scope.childrenOf(id)) { if (c.behavior?.slot === slot.id) return c; const deeper = findLayer(c.id); if (deeper) return deeper; } return undefined; };
            out.push({ tag: 'span', nodeId: findLayer(n.id)?.id, attrs: { class: `${template.id}-${slot.id}`, ...pressAttrsOf(template, slot.id) }, style: {}, html: `<svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true"><path d="${glyphPathD(slot.glyph)}" fill="currentColor"${glyphFillRuleAttr(slot.glyph)} /></svg>`, children: [] });
        }
        else if (slot.kind === 'line') {
            // A rule is drawn from its own layer, the vector line node of the canvas: its stroke colour, width and dash are the node's.
            const layer = below(n.id).find(c => c.behavior?.slot === slot.id);
            const el = layer && layer.visible !== false ? renderNode(layer, n, scope, false) : null;
            // The line's svg is the stroke's own thickness along the cross axis (a zero-size svg is not drawn) and spans its box along the axis, so a rule is as long as the box Play lays out,
            // not the length the canvas had. The stroke is centred on the box's zero-size axis, as on the canvas.
            if (el) el.html = lineSvg(el.html, slot.axis);
            if (el) out.push(el);
        }
        else if (slot.managed) {
            // The slot's own layer draws the icon its nested instance holds.
            const layer = below(n.id).find(c => c.behavior?.slot === slot.id);
            for (const def of slotDefsOf(template, slot.id)) {
                if (!iconDefOn(def, props)) continue;
                if (def.placement && !placementsOfDef(template, def, slot.id).includes(String(props[def.placement]))) continue;
                // A slot that hides while its value is empty (the clear icon) is kept and hidden, so Play shows it as the value is typed.
                const hidden = def.hideWhenEmpty !== undefined && String(props[def.hideWhenEmpty] ?? '') === '';
                const el = layer && renderNode(hidden ? { ...layer, visible: true } : layer, n, scope, true);
                if (!el) continue;
                const { position, left, top, width, height, ...style } = el.style;
                out.push({ ...el, attrs: { ...el.attrs, class: `${template.id}-${slot.id}`, ...(def.hideWhenEmpty !== undefined ? { 'data-role': slot.id, hidden } : {}) }, style });
                break;
            }
        }
    };
    // A container is one element of the template's class around the slots that name it, in anatomy order (the codegen writes the same).
    function emitContainer(slot, out) {
        if (slot.shownWhen !== undefined && !conditionHolds(slot.shownWhen, props)) return;
        // The container's layer is the visible one: a hidden copy left by an earlier edit is not the container Play draws.
        // A popup list that starts hidden on the canvas (`startHidden`) is still the box Play draws, so its hidden layer is the one it reads.
        const seen = c => slot.startHidden === true || c.visible !== false;
        const group = below(n.id).find(c => seen(c) && c.behavior?.group === slot.id) ?? below(n.id).find(c => seen(c) && c.behavior?.slot === slot.id);
        const inner = [];
        for (const child of template.anatomy.filter(c => c.parent === slot.id)) emitSlot(child, inner);
        for (const part of canvasPartsOf(template).filter(p => p.kind === 'frame' && p.parent === slot.id)) {
            const el = partElement(n, part.id, scope, `${template.id}-${part.id}`);
            if (!el) continue;
            if (part.spin) el.style.animation = SPIN_ANIMATION;
            if (part.pulse) el.style.animation = pulseAnimation(part.pulse.delayMs);
            if (part.scale) el.style.animation = scaleAnimation(part.scale.delayMs);
            if (part.loop && (part.loop.when === undefined || conditionHolds(part.loop.when, props))) el.style.animation = loopAnimation(template.id, part.id, part.loop);
            inner.push(el);
        }
        // A content slot the container holds is drawn in it, after its anatomy layers.
        for (const content of (template.slots ?? []).filter(s => s.parent === slot.id)) {
            const node = contentNodeOf(content);
            if (node) inner.push(node);
        }
        // A container that is a content slot draws the layers the instance holds in it, whatever they are (its starting layers are among them).
        if (group && (template.slots ?? []).some(s => [s.box ?? []].flat().includes(slot.id))) inner.splice(0, inner.length, ...renderChildren(group, scope));
        // A box of separators is a list (as the export writes it): each item, separator and ellipsis is an li.
        const listBox = (template.slots ?? []).some(s => s.between && [s.box ?? []].flat().includes(slot.id));
        if (listBox) inner.splice(0, inner.length, ...inner.map(child => ({ tag: 'li', attrs: {}, style: {}, children: [child] })));
        // A swap icon has no canvas layer: draw the component's own vectors in the slot colour (currentColor, like a bound nested icon).
        for (const def of swapDefsOf(template, slot.id)) {
            if (!iconDefOn(def, props)) continue;
            // A def with a managed slot of its own is drawn by the managed branch, from its canvas layer: only the layerless swap icon is drawn here.
            if (def.slot !== undefined && template.anatomy.some(s => s.id === def.slot && s.managed)) continue;
            const comp = scope.byId.get(props[def.component]);
            if (!comp) continue;
            // One positioned wrapper of the slot's class (its size and colour are the class's), holding the component's frame as a single svg that scales into it.
            const vectors = scope.childrenOf(comp.id).filter(c => VECTOR.includes(c.type)).map(vec => ({ ...vec, vars: { ...vec.vars, 'fills.0': vec.vars?.['fills.0'] ?? def.tokens.colour } }));
            inner.push({ tag: 'div', attrs: { class: `${template.id}-${def.slot}` }, style: { position: 'relative', flexShrink: '0', overflowX: 'clip', overflowY: 'clip' }, html: frameSvg(comp, vectors, scope), children: [] });
        }
        // A container that holds a picture draws it on its own element (its box clips it); the class's flat colour stays under it as the fallback.
        const pic = { ...(imageFillStyleOf(group?.fills, scope.assets) ?? {}) };
        const picTop = (group?.fills ?? []).find(f => (f.type === 'image' || f.type === 'pattern') && f.visible !== false);
        const picBox = group && group.w > 0 && group.h > 0 ? { w: group.w, h: group.h } : undefined;
        const picSvg = picTop?.type === 'pattern' ? patternLonghands(picTop, scope.assets, id => scope.byId.get(id), picBox) : picTop && imageSvgLayer(picTop, scope.assets);
        if (picSvg) Object.assign(pic, { backgroundImage: picSvg.image, backgroundSize: picSvg.size, backgroundPosition: picSvg.position, backgroundRepeat: picSvg.repeat });
        // A gradient on top paints over the class: the inline background is the layer's own list, as the canvas stacks it.
        if ((group?.fills ?? []).some(f => isGradientFill(f) && f.visible !== false)) {
            const { background } = cssBackgroundOf(displayFills(group), scope.assets, id => scope.byId.get(id), picBox);
            if (background) pic.background = background;
        }
        // A windowed box (a Pagination's page list): the box says the window's inputs, and each item its index, so Play can re-label the items on a click.
        const windowed = (template.slots ?? []).find(s => s.window !== undefined && s.box === slot.id);
        // A mirrored box (a Select's options): Play copies the label of the item clicked into the owner's mirror text (mirror.js).
        const mirrored = (template.slots ?? []).find(s => s.mirror !== undefined && s.box === slot.id);
        // A popup box's options take focus by script (the arrows), not in the tab order: tabindex -1 (popup.js).
        const popupAttrs = popupAttrsOf(template, slot.id);
        // A fill box (a rating's stars) says the attribute of its items' filled state while it is not read only: a click fills up to the item (fill-play.js).
        const fillSlot = (template.slots ?? []).find(s => s.fillBy !== undefined && s.box === slot.id);
        if (fillSlot && props[fillSlot.fillBy.readOnly] !== true) popupAttrs['data-fill-by'] = `data-${fillSlot.fillBy.prop.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`)}`;
        if (Object.keys(popupAttrs).length) for (const child of inner) if (child.attrs?.['data-toggle'] !== undefined) child.attrs.tabindex = '-1';
        const el = { tag: listBox ? 'ol' : 'div', nodeId: group?.id, attrs: { class: `${template.id}-${slot.id}`, ...groupPressAttrsOf(template, slot.id), ...(windowed ? windowAttrsOf(windowed, props) : {}), ...(mirrored ? mirrorAttrsOf(mirrored) : {}), ...popupAttrs }, style: pic, children: windowed ? indexed(inner) : inner };
        // A column of a time panel scrolls (its frame is clipped to a few options): the stylesheet of the export says the same (codegen timePanelRules).
        if (template.timePanel?.columns.includes(slot.id)) el.style.overflowY = 'auto';
        // A container that turns (the Spin's dot holder) turns as a whole in Play: its own spin, so its dots keep their place.
        if (slot.spin) el.style.animation = spinAnimation(slot.spin);
        if (slot.loop && (slot.loop.when === undefined || conditionHolds(slot.loop.when, props))) el.style.animation = loopAnimation(template.id, slot.id, slot.loop);
        const clip = group && videoElement(group, scope, {});
        if (clip) {
            clip.style = { position: 'absolute', inset: '0', objectFit: clip.style.objectFit, objectPosition: clip.style.objectPosition, width: '100%', height: '100%', borderRadius: pic.borderRadius || 'inherit' };
            el.style.position = el.style.position ?? 'relative';
            el.style.overflow = el.style.overflow ?? 'hidden';
            inner.unshift(clip);
        }
        out.push(el);
    }
    for (const slot of template.anatomy.filter(s => !s.parent)) {
        if (slot.kind !== 'frame') { emitSlot(slot, children); continue; }
        emitContainer(slot, children);
    }
    if (!framePartsDrawn && !template.anatomy.some(s => s.kind === 'text' || s.kind === 'control')) drawFrameParts(children);
    // The content slots, after the other layers as the export writes them: the slot element (class <template>-<slot>) around the layers the instance holds.
    // With no layers the element is there, empty, only for a slot with showEmpty.
    for (const slot of (template.slots ?? []).filter(s => s.parent === undefined && s.box === undefined)) {
        const node = contentNodeOf(slot);
        if (node) children.push(node);
    }
    // The stroke is the host's own border, so the children sit where the compensated padding
    // puts them, as on the canvas (the border is inside the box). A CSS outline is not used for it: it would override the focus ring.
    // The shape comes from the instance, as on the canvas. A bound stroke takes its colour from the host (the class rules).
    const shape = { ...n };
    if (shape.radius === undefined) shape.radius = master.radius;
    if (shape.radii === undefined) shape.radii = master.radii;
    const customDash = shape.strokeDash !== undefined || shape.strokeGap !== undefined || (shape.strokeCap !== undefined && shape.strokeCap !== 'butt');
    const hasStroke = strokeIsOn(shape);
    const known = new Set((scope.variables.items || []).map(i => i.id));
    const bound = hasStroke && shape.vars?.stroke != null && known.has(shape.vars.stroke);
    const useSvg = hasStroke && customDash && !bound; const bw = typeof shape.strokeWidth === 'number' && shape.strokeWidth > 0 ? shape.strokeWidth : 0; const lineStyle = shape.strokeStyle === 'dash' ? 'dashed' : 'solid';
    // A bound stroke is always a CSS border (its colour follows the host's states); an unbound one with its own dash lengths is SVG.
    const strokeEl = hasStroke ? (customDash && !bound ? strokeOverlayEl(shape) : null) : null;
    if (strokeEl) children.push(strokeEl);
    // The root is a flex row like the canvas auto layout frame (codegen emits the same rules as inline-flex; see displayRules).
    // The stroke overlay is absolutely positioned, so it is not a laid-out child.
    // A top-level component that hugs its content is inline-flex, so it keeps its natural width in the frame (as the export's root does).
    const flowCount = children.length - (strokeEl ? 1 : 0);
    // The component class carries the master's fixed width; an instance that fills or hugs takes its node's sizing instead (the same rule the export reads).
    const ownWidth = rootClassWidth(master) !== null && ownSizingOf(n, 'h') !== 'fixed' ? { width: 'auto' } : {};
    const style = { display: ownSizingOf(n, 'h') === 'hug' && !parent ? 'inline-flex' : 'flex', boxSizing: 'border-box', ...fields.vars, ...fields.style, ...placement(n, parent, scope.responsive), ...ownWidth, ...rootLayoutOf(instanceLayoutOf(master, n), flowCount) };
    // The host draws its own border, and the box is positioned for it.
    if (hasStroke) {
        Object.assign(style, useSvg ? { borderWidth: '0px', borderStyle: 'none', ...(template.display.root.paddingX ? { paddingInline: `var(${cssVarOf(template.id, template.display.root.paddingX)})` } : {}), ...(template.display.root.paddingY ? { paddingBlock: `var(${cssVarOf(template.id, template.display.root.paddingY)})` } : {}) } : (() => { if (!useSvg && lineStyle === 'solid' && strokeSidesUniform(shape) && shape.strokeSides === undefined && 'stroke' in (template.display.root ?? {}) && !('shadow' in template.display.root) && !('paddingX' in template.display.root) && !('paddingY' in template.display.root) && bw > 0) { const width = `var(${cssVarOf(template.id, template.display.root.strokeWidth)})`; return { borderWidth: '0px', borderStyle: 'none', outline: `${width} solid ${bound ? `var(${cssVarOf(template.id, template.display.root.stroke)})` : colorWithAlpha(shape.stroke, shape.strokeOpacity)}`, outlineOffset: `calc(-1 * ${width})`, backgroundClip: 'border-box' }; } const uniform = strokeSidesUniform(shape); if (!uniform) { const s = strokeSideWidths(shape); const per = {}; for (const [k, v] of [['Top', s.t], ['Right', s.r], ['Bottom', s.b], ['Left', s.l]]) { per[`border${k}Width`] = `${v}px`; per[`border${k}Style`] = v > 0 ? lineStyle : 'none'; if (!bound && v > 0) per[`border${k}Color`] = colorWithAlpha(shape.stroke, shape.strokeOpacity); } per.backgroundClip = 'border-box'; return per; } return bw > 0 ? { borderWidth: `${bw}px`, borderStyle: lineStyle, ...(bound ? {} : { borderColor: colorWithAlpha(shape.stroke, shape.strokeOpacity) }), backgroundClip: 'border-box' } : { borderWidth: '0px', borderStyle: 'none' }; })()); if (hasStroke && !style.position) style.position = 'relative';
    }
    // A link's href is its text prop; Play draws it (and keeps a click from leaving the stage, see play.js), the canvas has none.
    if (template.element.hrefProp && String(props[template.element.hrefProp] ?? '') !== '' && !(template.element.disabledState !== undefined && stateOn(template, template.element.disabledState, props)) && !(template.element.hrefUnless !== undefined && props[template.element.hrefUnless] === true)) attrs.href = String(props[template.element.hrefProp]);
    // What the designer set on the instance's own layers that the template's tokens do not give: bound to a variable it resolves, unbound it is the raw value (see node-overrides.js).
    const modes = Object.fromEntries(variableProps(template).map(([dim]) => [dim, attrs[`data-${dim}`] || null]));
    // The token values at rest: a persistent state the props switch on (disabled, loading) is off here. With it on, a layer bound to the
    // rest colour would look overridden, and Play would write that colour inline over the state's own rule (the disabled Button drew its Solid colour).
    const restProps = { ...props };
    for (const [name, def] of Object.entries(template.persistentStates ?? {})) if (def.prop && stateOn(template, name, props)) restProps[def.prop] = false;
    const tokenVars = previewOf(template, binding, modes, scope.variables, restProps).vars;
    const keyOf = new Map([[n.id, 'root']]);
    for (const key of Object.keys(template.display)) {
        if (key === 'root') continue;
        const layer = below(n.id).find(c => c.behavior?.slot === key || c.behavior?.group === key || c.behavior?.part === key) ?? (key === primarySlotOf(template) ? labelEntry?.node : undefined);
        if (layer) keyOf.set(layer.id, key);
    }
    const drawOverrides = (el, node) => {
        const key = node && keyOf.get(node.id);
        if (!key) return;
        const drawn = overrideStyleOf({ template, key, node, tokenVars, variables: scope.variables, modeOf: c => (c ? resolveMode(c, node, scope.byId, scope.pageVarModes) : null) });
        // A text whose colour Play left to the stylesheet (a hover rule recolours it) keeps it there.
        if (node.type === 'text' && node.behavior?.slot !== undefined && !('color' in el.style)) delete drawn.color;
        Object.assign(el.style, drawn);
    };
    drawOverrides({ style }, n);
    const visit = els => { for (const el of els) { if (el.nodeId !== undefined) drawOverrides(el, scope.byId.get(el.nodeId)); visit(el.children); } };
    visit(children);
    const rootClip = fieldWritersOf(template).some(w => w.field === 'imageFill' && w.key === 'root') ? videoElement(n, scope, {}) : null;
    if (rootClip) {
        rootClip.style = { position: 'absolute', inset: '0', objectFit: rootClip.style.objectFit, objectPosition: rootClip.style.objectPosition, width: '100%', height: '100%', borderRadius: style.borderRadius || 'inherit' };
        style.position = style.position ?? 'relative';
        style.overflow = style.overflow ?? 'hidden';
        children.unshift(rootClip);
    }
    return { tag, nodeId: n.id, attrs, style, children };
}


/**
 * The overlay drawing a box's stroke above its fill and its content, or null when it has no stroke. The overlay always spans the
 * box, so it follows hug and fill boxes; the SVG inside draws at the box size (see fluidStrokeOverlay).
 * @param {any} n
 * @returns {Element | null}
 */
function strokeOverlayEl(n) {
    const html = strokeOverlay(n, n.type === 'frame' && fluidStrokeOf(n));
    if (html === undefined) return null;
    // An overlay that holds the stroke's area path carries what Play needs to redraw it at the box's laid-out size (see play.js `fitStrokeArea`): the path is made at the design size.
    const area = html.includes('data-area') ? { 'data-stroke-area': JSON.stringify(strokeAreaSourceOf(n)), ...(n.strokeLayer ? { 'data-stroke-paint': JSON.stringify({ id: n.strokeLayer.id, paint: n.strokeFill, pad: Math.max(0, n.strokeWidth || 0) }) } : {}) } : {};
    return { tag: 'div', attrs: area, style: { position: 'absolute', left: '0px', top: '0px', width: '100%', height: '100%', pointerEvents: 'none' }, html, children: [] };
}

/** @param {any} n */
const isAutoLayout = n => !!n.layout && n.layout !== 'none';

/**
 * Where a node sits. The top-level frame fills the window when responsive, else keeps its size. A child of an auto layout frame is in
 * its flow; a child of a plain frame is placed absolutely at its x and y. Sizes follow the sizing of each axis: see `flowSizing`.
 * @param {any} n
 * @param {any} parent
 * @param {boolean} responsive
 */
function placement(n, parent, responsive) {
    /** @type {Record<string, string>} */
    const style = {};
    if (!parent) {
        // A top-level layer is its frame's size, unless it hugs its content (a component instance): then its content gives the size, as it does on the canvas.
        // Responsive fills the window with a top-level frame only; a top-level component instance keeps its own size (as in actual size), so a
        // loose Button is not stretched over the window and its box and fill are not lost.
        if (responsive && !n.isInstance) Object.assign(style, { width: '100%', height: '100%' });
        else Object.assign(style, ownSizingOf(n, 'h') === 'hug' ? {} : { width: `${n.w}px` }, ownSizingOf(n, 'v') === 'hug' ? {} : { height: `${n.h}px` });
    }
    else if (isAutoLayout(parent) && n.layoutPositioning !== 'absolute') {
        Object.assign(style, flowSizing(n, parent));
    }
    else {
        Object.assign(style, { position: 'absolute', left: `${n.x}px`, top: `${n.y}px` });
        if (ownSizingOf(n, 'h') !== 'hug') style.width = `${n.w}px`;
        if (ownSizingOf(n, 'v') !== 'hug') style.height = `${n.h}px`;
    }
    // A frame's own min and max sizes bound it, as on the canvas (a hug Switch track keeps its minimum width). An instance reads them from its class rule, which follows its mode.
    if (!n.isInstance) for (const [css, v] of [['minWidth', n.minW], ['maxWidth', n.maxW], ['minHeight', n.minH], ['maxHeight', n.maxH]]) if (typeof v === 'number') style[css] = `${v}px`;
    const transform = transformOf(n);
    if (transform) style.transform = transform;
    return style;
}

/**
 * The transform of a layer: its flip about its centre, then its rotation. The canvas applies the flip first, so the CSS list is the
 * rotation first (it is applied last).
 * @param {any} n
 * @returns {string}
 */
function transformOf(n) {
    const parts = [];
    if (n.rotation) parts.push(`rotate(${n.rotation}deg)`);
    if (n.flipX) parts.push('scaleX(-1)');
    if (n.flipY) parts.push('scaleY(-1)');
    return parts.join(' ');
}

/**
 * The overflow of a frame: the axes its scroll behaviour opens. Every other axis clips only when the frame's Clip content is on, as on the canvas: a frame that does not clip
 * lets its children's shadows and overhangs show, and a frame's own clip never cuts its own box-shadow. A template instance has no scroll behaviour:
 * the validator refuses one, and Play ignores any it finds.
 * @param {any} n
 * @returns {Record<string, string>}
 */
export function overflowOf(n) {
    const mode = n.isInstance ? 'none' : (n.prototype?.overflow ?? 'none');
    const scrollX = mode === 'horizontal' || mode === 'both', scrollY = mode === 'vertical' || mode === 'both';
    // `clip` (not `hidden`) so a centred stroke's outer half, which lies outside the box, is not cut; the margin is that half.
    const rest = n.clip === true ? 'clip' : 'visible';
    const style = { overflowX: scrollX ? 'auto' : rest, overflowY: scrollY ? 'auto' : rest };
    // The margin lets an overlay-drawn stroke's outer part show: a centred stroke's half, or a per-side outside stroke's widest side.
    const margin = centredStrokeHalf(n) || outsideOverlayMargin(n);
    if (margin) style.overflowClipMargin = `${margin}px`;
    return style;
}

/**
 * Half of a frame's centred stroke, the part that lies outside its box: the widest side's half. Zero for no stroke, or one not centred.
 * @param {any} n
 */
function centredStrokeHalf(n) {
    if (n.type !== 'frame' || !strokeIsOn(n) || (n.strokeAlign ?? 'center') !== 'center') return 0;
    const s = strokeSideWidths(n);
    return Math.max(s.t, s.r, s.b, s.l) / 2;
}

/**
 * The clip margin an overlay-drawn outside stroke needs: its widest side, so the part beyond the box still shows. Zero for no stroke,
 * for any other alignment, and for an outside stroke drawn as a CSS outline, which the clip does not cut.
 * @param {any} n
 */
function outsideOverlayMargin(n) {
    if (n.type !== 'frame' || !strokeIsOn(n) || (n.strokeAlign ?? 'center') !== 'outside' || outlineDrawn(n)) return 0;
    const s = strokeSideWidths(n);
    return Math.max(s.t, s.r, s.b, s.l);
}

/**
 * The fill of a box as CSS. Each visible fill is one layer, the first on top, as the canvas stacks them. A solid fill is the background
 * colour; a gradient or an image is a background layer. An image layer paints its asset.
 * @param {any} n
 * @param {any} scope
 * @returns {Record<string, string>}
 */
function fillStyle(n, scope) {
    const lookup = id => scope.byId.get(id);
    const { background, unsupported, filter, blend } = cssBackgroundOf(displayFills(n), scope.assets, lookup);
    for (const type of unsupported) scope.unsupported.push({ nodeId: n.id, type: `${type} fill` });
    const out = background ? { background } : {};
    if (blend) out.backgroundBlendMode = blend;
    if (filter) out.filter = filter;
    return out;
}

/** Figma's Autoplay, Loop and Sound are the fill's settings (autoplay and loop on, sound off by default); muted and playsinline are the HTML translation that lets autoplay work. */
function videoElement(n, scope, style) {
    const fill = displayFills(n).find(f => f.type === 'video' && f.visible !== false);
    if (!fill) return null;
    const src = fill.video && scope.assets[fill.video];
    if (!src) return null;
    const fit = videoObjectFit(fill.mode), position = videoObjectPosition(fill);
    const poster = videoPosterOf(fill, scope.assets) ?? undefined;
    return { tag: 'video', nodeId: n.id, attrs: { src, ...(poster ? { poster } : {}), autoplay: fill.autoplay !== false, muted: fill.sound !== true, loop: fill.loop !== false, playsinline: true }, style: { ...style, objectFit: fit, objectPosition: position, width: '100%', height: '100%' }, children: [] };
}

/**
 * The border radius of a box: one radius, or the four corners in order (top-left, top-right, bottom-right, bottom-left).
 * @param {any} n
 * @returns {Record<string, string>}
 */
function radiusStyle(n) {
    if (!n.radius && !hasRadii(n)) return {};
    const r = cornerRadii(n);
    return { borderRadius: r.every(v => v === r[0]) ? `${r[0]}px` : r.map(v => `${v}px`).join(' ') };
}

/**
 * The stroke of a rectangle or an ellipse as an SVG overlay, over its CSS fill. Undefined when it has no stroke.
 * @param {any} n
 * @returns {string | undefined}
 */
function strokeOverlay(n, fluid = false) {
    if (!strokeIsOn(n)) return undefined;
    if (fluid) return fluidStrokeOverlay(n);
    return svgMarkup(n, `fill="none" ${svgStrokeAttrs(n, svgNumber, escapeAttr)}`, true);
}

/**
 * Whether a frame's stroke can be drawn to follow its box. A uniform stroke is one rectangle the box size drives; a per-side stroke
 * is one bar per side (see fluidSideBars). A uniform stroke needs one radius on every corner; anything else keeps the fixed overlay.
 * @param {any} n
 * @returns {boolean}
 */
function fluidStrokeOf(n) {
    if (!strokeIsOn(n) || n.strokeLayer || (n.strokeAlign === 'outside' && strokeSidesUniform(n) && !outlineDrawn(n))) return false;
    if (!strokeSidesUniform(n)) return true;
    const radii = hasRadii(n) ? n.radii : [n.radius || 0];
    return radii.every(v => (+v || 0) === (+radii[0] || 0));
}

/**
 * A frame stroke drawn at its box, not at the design size: the SVG fills the box (no viewBox, so lengths stay in px) and the
 * outline spans it in full, so the stroke sits on the box edges whatever the box size. An inside stroke is clipped to the
 * box, mirroring the fixed overlay's doubled-width stroke. An outside stroke never reaches here: a solid one is a CSS outline, a painted one is the stroke area at the design size.
 * @param {any} n a frame with a fluid stroke (see fluidStrokeOf)
 * @returns {string}
 */
function fluidStrokeOverlay(n) {
    if (!strokeSidesUniform(n)) return fluidSideBars(n);
    const w = n.strokeWidth, f = svgNumber, e = escapeAttr;
    const prefix = `${String(n.id).replace(/[^A-Za-z0-9_-]/g, '_')}-`;
    // Raw, not design-clamped: the browser clamps against the box it draws. Lengths are px (no viewBox), so the stroke keeps its width.
    const rx = Math.max(0, +((hasRadii(n) ? n.radii[0] : n.radius) || 0));
    const rect = attrs => `<rect x="0" y="0" width="100%" height="100%" rx="${f(rx)}" ${attrs}/>`;
    const dash = strokeDashArray(n);
    const doubled = `fill="none" stroke="${e(n.stroke)}" stroke-opacity="${f(n.strokeOpacity ?? 1)}" stroke-width="${f(w * 2)}" stroke-linejoin="${n.strokeJoin || 'round'}" stroke-linecap="${n.strokeCap || 'round'}" stroke-miterlimit="${f(strokeMiterLimit(n))}"${dash.length ? ` stroke-dasharray="${dash.map(f).join(' ')}"` : ''}`;
    if ((n.strokeAlign ?? 'center') === 'inside') {
        const stroked = rect(doubled);
        return `<svg width="100%" height="100%" overflow="visible" style="position:absolute;left:0;top:0;display:block;overflow:visible"><clipPath id="${prefix}k">${rect('')}</clipPath><g clip-path="url(#${prefix}k)">${stroked}</g></svg>`;
    }
    return `<svg width="100%" height="100%" overflow="visible" style="position:absolute;left:0;top:0;display:block;overflow:visible">${rect(`fill="none" ${svgStrokeAttrs(n, f, e)}`)}</svg>`;
}

/**
 * A per-side frame stroke drawn at its box: one bar per nonzero side, placed over the box edges the way the canvas draws its fillRect
 * bars (see paintStroke). Lengths span the box in full, so the bars sit on the edges whatever the box size; widths stay in px, so the
 * stroke keeps its widths. A rounded inside stroke is clipped to the box, as the canvas clips it to the path; other alignments draw
 * their bars whole, as the canvas does.
 * @param {any} n a frame with a per-side stroke
 * @returns {string}
 */
function fluidSideBars(n) {
    const f = svgNumber, e = escapeAttr;
    const prefix = `${String(n.id).replace(/[^A-Za-z0-9_-]/g, '_')}-`;
    const { t, r, b, l } = strokeSideWidths(n);
    const align = n.strokeAlign ?? 'center';
    const off = v => align === 'inside' ? 0 : align === 'center' ? v / 2 : v;
    const fl = `fill="${e(n.stroke)}" fill-opacity="${f(n.strokeOpacity ?? 1)}"`;
    const rx = Math.max(0, +((hasRadii(n) ? n.radii[0] : n.radius) || 0));
    const bar = (key, left, top, width, height) => {
        const clip = align === 'inside' && rx > 0 ? `<clipPath id="${prefix}s-${key}"><rect x="0" y="0" width="100%" height="100%" rx="${f(rx)}"/></clipPath>` : '';
        const rect = `<rect x="0" y="0" width="100%" height="100%" ${fl}/>`;
        return `<svg style="position:absolute;left:${left};top:${top};width:${width};height:${height};display:block;overflow:visible">${clip}${clip ? `<g clip-path="url(#${prefix}s-${key})">${rect}</g>` : rect}</svg>`;
    };
    const px = v => `${f(v)}px`, span = extra => extra > 0 ? `calc(100% + ${f(extra)}px)` : '100%', at = v => v > 0 ? `-${px(v)}` : '0px';
    const edge = v => v > 0 ? `calc(100% - ${px(v)})` : '100%';
    const bars = [];
    if (t > 0) bars.push(bar('t', at(off(l)), at(off(t)), span(off(l) + off(r)), px(t)));
    if (b > 0) bars.push(bar('b', at(off(l)), edge(b - off(b)), span(off(l) + off(r)), px(b)));
    const sideTop = t > 0 && off(t) > 0 ? `-${px(off(t))}` : '0px';
    const sideHeight = span((t > 0 ? off(t) : 0) + (b > 0 ? off(b) : 0));
    if (l > 0) bars.push(bar('l', at(off(l)), sideTop, px(l), sideHeight));
    if (r > 0) bars.push(bar('r', edge(r - off(r)), sideTop, px(r), sideHeight));
    return bars.join('');
}

/**
 * The part of a uniform outside frame stroke that lies outside its box, as a CSS outline. An overlay inside the frame would only draw
 * the part the frame clips; an outline is not cut by the frame's own clip. A per-side outside stroke, and one painted with more than a colour
 * (a CSS outline takes only a colour), have no outline form: they are an overlay of the stroke area with a clip margin instead (see
 * outsideOverlayMargin).
 * @param {any} n
 * @returns {string | undefined}
 */
function frameOutlineOf(n) {
    if (!outlineDrawn(n)) return undefined;
    return `${strokeSideWidths(n).t}px solid ${colorWithAlpha(n.stroke, n.strokeOpacity)}`;
}

/**
 * Whether a frame's outside stroke is drawn as a CSS outline: uniform, and a plain colour.
 * @param {any} n
 */
function outlineDrawn(n) {
    return n.type === 'frame' && strokeIsOn(n) && n.strokeAlign === 'outside' && strokeSidesUniform(n) && (!n.strokeFill || n.strokeFill.type === 'solid');
}

/**
 * An outline drawn as SVG: an arc, a line or a vector path, with its fill and its stroke.
 * @param {any} n
 * @param {any} scope
 * @returns {string}
 * @param {boolean} [icon] true inside a managed icon slot (see renderNode)
 */
function vectorMarkup(n, scope, icon = false) {
    const fill = n.type === 'line' ? 'fill="none"' : fillAttrs(n, scope, icon);
    return svgMarkup(n, `${fill} ${svgStrokeAttrs(n, svgNumber, escapeAttr, icon)}`);
}

/**
 * The SVG of one shape with its attributes, and the area of an inside or outside stroke.
 * @param {any} n
 * @param {string} attrs
 * @returns {string}
 */
function svgMarkup(n, attrs, resizable = false) {
    return `<svg width="${n.w}" height="${n.h}" viewBox="0 0 ${n.w} ${n.h}" overflow="visible" style="position:absolute;left:0;top:0;display:block;overflow:visible">${svgParts(n, attrs, resizable)}</svg>`;
}

/**
 * The shape of one outline, and the path of its stroke when SVG attributes cannot draw it, without the svg that holds them (see svgMarkup).
 * @param {any} n
 * @param {string} attrs
 * @returns {string}
 */
function svgParts(n, attrs, resizable = false) {
    return svgShapeEl(n, svgNumber, attrs) + svgStrokeExtra(n, svgNumber, escapeAttr, resizable);
}

/**
 * A component's vectors as ONE svg whose viewBox is the component's frame, at the full size of its holder: the icon scales with the holder, uniformly
 * (the svg keeps its aspect), as a nested instance sized to a slot does. Each vector sits where its frame lays it: filling its axis, or at its own offset.
 * @param {any} comp
 * @param {any[]} vectors
 * @param {any} scope
 * @returns {string}
 */
function frameSvg(comp, vectors, scope) {
    const auto = isAutoLayout(comp), pad = Number(comp.padding) || 0;
    const shapes = vectors.map(vec => {
        const flow = auto && vec.layoutPositioning !== 'absolute', fillH = flow && vec.layoutSizingH === 'fill', fillV = flow && vec.layoutSizingV === 'fill';
        const box = { ...vec, w: fillH ? comp.w - 2 * pad : vec.w, h: fillV ? comp.h - 2 * pad : vec.h };
        const body = svgParts(box, `${fillAttrs(box, scope, true)} ${svgStrokeAttrs(box, svgNumber, escapeAttr, true)}`);
        return `<g transform="translate(${svgNumber(flow ? pad : vec.x)} ${svgNumber(flow ? pad : vec.y)})">${body}</g>`;
    });
    return `<svg viewBox="0 0 ${comp.w} ${comp.h}" width="100%" height="100%" overflow="visible" style="display:block;overflow:visible">${shapes.join('')}</svg>`;
}

/**
 * The fill attributes of an SVG outline: its first visible fill when it is solid. A gradient or an image on an SVG outline is not drawn
 * yet, and a second fill is not drawn; both are reported.
 * @param {any} n
 * @param {any} scope
 * @param {boolean} [icon] true inside a managed icon slot: a bound fill paints in the slot colour
 */
function fillAttrs(n, scope, icon = false) {
    const fills = getFills(n).filter(f => f.visible !== false);
    if (fills.length > 1) scope.unsupported.push({ nodeId: n.id, type: 'multiple fills on a vector layer' });
    const [first] = fills;
    if (!first) return 'fill="none"';
    if (first.type !== 'solid' || !first.color || first.color === 'none') {
        scope.unsupported.push({ nodeId: n.id, type: `${first.type} fill on a vector layer` });
        return 'fill="none"';
    }
    if (icon && n.vars?.['fills.0']) return `fill="currentColor" fill-opacity="${svgNumber(first.opacity ?? 1)}"`;
    return `fill="${escapeAttr(first.color)}" fill-opacity="${svgNumber(first.opacity ?? 1)}"`;
}

/**
 * The effects of a layer as CSS. Drop and inner shadows are box shadows; on a text or vector layer a drop shadow is a filter, because the
 * shadow follows the glyphs or the outline. Layer blur is a filter; background blur is a backdrop filter. Effects the DOM has no form for
 * (glass, an inner shadow on text) are reported. Only the effects list is read.
 * @param {any} n
 * @param {any} scope
 * @param {boolean} onOutline true for text and vector layers
 * @returns {Record<string, string>}
 */
function effectStyle(n, scope, onOutline) {
    const shadows = [], filters = [], backdrops = [];
    for (const e of (Array.isArray(n.effects) ? n.effects : []).filter(x => x.visible !== false)) {
        if (e.type === 'drop') {
            if (onOutline) filters.push(`drop-shadow(${e.x || 0}px ${e.y || 0}px ${e.blur || 0}px ${colorWithAlpha(e.color ?? '#000000', e.opacity ?? 0.25)})`);
            else shadows.push(shadowCss(e));
        }
        else if (e.type === 'inner') {
            if (onOutline) scope.unsupported.push({ nodeId: n.id, type: 'inner shadow on a text or vector layer' });
            else shadows.push(shadowCss(e));
        }
        else if (e.type === 'layerBlur') filters.push(`blur(${(e.radius || 0) / 2}px)`);
        else if (e.type === 'bgBlur') backdrops.push(`blur(${(e.radius || 0) / 2}px)`);
        else scope.unsupported.push({ nodeId: n.id, type: e.type });
    }
    /** @type {Record<string, string>} */
    const style = {};
    if (shadows.length) style.boxShadow = shadows.join(', ');
    if (filters.length) style.filter = filters.join(' ');
    if (backdrops.length) style.backdropFilter = backdrops.join(' ');
    return style;
}

/**
 * The opacity of a layer, when it is not fully opaque.
 * @param {any} n
 * @returns {Record<string, string>}
 */
function opacityOf(n) {
    return n.opacity !== undefined && n.opacity !== 1 ? { opacity: String(n.opacity) } : {};
}


/**
 * A text layer: a span with its characters, or one span per style run when it has several (rich text).
 * @param {any} n
 * @param {Record<string, string>} style
 * @returns {Element}
 */
/**
 * A truncated row's ellipsis: a press that opens a dropdown of the items its box hides (their first text, as the menu's lines). The menu is hidden by the
 * stylesheet until the root says it is open (press.js OVERFLOW_ATTR).
 */
function overflowElement(n, scope, owner, style) {
    const box = scope.byId.get(n.parentId);
    const hidden = box ? scope.childrenOf(box.id).filter(c => c.isInstance && c.visible === false) : [];
    const menu = { tag: 'span', attrs: { class: `${owner.id}-menu` }, style: {}, children: hidden.map(c => ({ tag: 'span', attrs: { class: `${owner.id}-menu-item` }, style: {}, text: firstTextOf(c, scope) ?? '', children: [] })) };
    return { tag: 'span', nodeId: n.id, attrs: { class: `${owner.id}-${n.behavior.slot}`, 'data-press': 'overflow' }, style: { ...style, position: 'relative', cursor: 'pointer' }, children: [{ tag: 'span', attrs: {}, style: {}, text: n.text ?? '', children: [] }, menu] };
}
/** The first text under a layer (the label of a Link instance), or null when it has none. */
function firstTextOf(n, scope) {
    for (const c of scope.childrenOf(n.id)) { if (c.type === 'text') return c.text ?? ''; const t = firstTextOf(c, scope); if (t !== null) return t; }
    return null;
}
function textElement(n, style) {
    if (n.spans?.length > 1) return { tag: 'span', nodeId: n.id, attrs: {}, style, children: n.spans.map(s => spanElement(s)) };
    return { tag: 'span', nodeId: n.id, attrs: {}, style, text: n.text ?? '', children: [] };
}

/**
 * One style run of a rich text layer. It sets only the properties it has; the rest come from the layer.
 * @param {any} s
 * @returns {Element}
 */
function spanElement(s) {
    /** @type {Record<string, string>} */
    const color = topColorOf(s);
    const style = { color: color !== 'none' ? colorWithAlpha(color, topOpacityOf(s)) : 'transparent' };
    if (s.fontFamily) style.fontFamily = s.fontFamily;
    if (s.fontSize) style.fontSize = `${s.fontSize}px`;
    if (s.fontWeight) style.fontWeight = String(s.fontWeight);
    if (s.fontStyle) style.fontStyle = s.fontStyle;
    if (s.textDecoration && s.textDecoration !== 'none') style.textDecoration = s.textDecoration;
    return { tag: 'span', attrs: {}, style, text: s.text ?? '', children: [] };
}

/**
 * Font, colour, size, alignment, stroke, truncation and wrap of a text layer. The fill is the text colour; a layer with no fill draws no
 * colour, as on the canvas. A stroke is a text stroke centred on the glyphs.
 * @param {any} n
 */
function textStyle(n) {
    /** @type {Record<string, string>} */
    const style = {
        fontFamily: n.fontFamily ?? 'sans-serif',
        fontSize: `${n.fontSize ?? 14}px`,
        fontWeight: String(n.fontWeight ?? 400),
        fontStyle: n.fontStyle ?? 'normal',
        color: topColorOf(n) !== 'none' ? colorWithAlpha(topColorOf(n), topOpacityOf(n)) : 'transparent',
        lineHeight: String(n.lineHeight ?? 1.2),
        textAlign: n.textAlign ?? 'left',
        whiteSpace: 'pre-wrap',
    };
    if (strokeIsOn(n)) style.WebkitTextStroke = `${n.strokeWidth}px ${colorWithAlpha(n.stroke, n.strokeOpacity)}`;
    if (n.letterSpacing) style.letterSpacing = `${n.letterSpacing}px`;
    if (n.textDecoration && n.textDecoration !== 'none') style.textDecoration = n.textDecoration;
    if (n.textCase === 'upper') style.textTransform = 'uppercase';
    else if (n.textCase === 'lower') style.textTransform = 'lowercase';
    else if (n.textCase === 'title') style.textTransform = 'capitalize';
    if (n.textTruncate) {
        Object.assign(style, { display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: String(Math.max(1, Math.floor(+n.maxLines) || 1)), overflow: 'hidden' });
    }
    if (n.textWrap === 'balance') style.textWrap = 'balance';
    return style;
}
