// Code generator (stage 8). Pure: a template, its master's binding, the document's variables and a component name in; a React
// component (JSX) and its stylesheet out. Both come from the schema and the same resolver the preview uses, so the same inputs
// give the same text. If any token is unresolved for any mode, nothing is written: the result has no files and lists the reasons.
import { previewOf } from './preview.js';
import { getFills, gradientCss, imageAdjustFilter, imageFillLayout, imageRotationOf, isGradientFill, patternLayout, topFillOf, videoObjectFit, videoObjectPosition } from '../geometry/fills.js';
import { variableProps } from './registry.js';
import { emptySlotFloor, slotHolderLayout } from './content-slots.js';
import { resolveProps } from './instance-props.js';
import { popupBoxOf, popupPlacementOf, NODE_FIELDS, NODE_PROPERTIES, LOADING_OPACITY, dismissKeyOf, elementTagOf, textDecorationOf, textPropOfKey, alignValuesOf, enumAttrOf, canvasPartsOf, fieldWritersOf, localAttrOf, maskUnlessOf, placeholderPartOf, stateAttributesOf, targetKindOf, toggleStatesOf } from './display.js';
import { pathCommands, svgPathD } from '../geometry/shapes.js';
import { boxesOf, controlOf, iconDefsOf, placementsOfDef, slotDefsOf, swapDefsOf } from './anatomy.js';
import { cssVarOf, splitColor, THEME_COLLECTION, tokenValueOf } from './tokens.js';
import { glyphFillRuleAttr, glyphPathD } from './glyphs.js';
import { commitNumber, resizeHeight, resizeLimits, startResizeDrag } from '../prototype/press.js';
import { nextOption } from '../prototype/popup.js';
import { glyphTests } from './validate-schema.js';
import { stateSwaps } from './state-bindings.js';

/** The CSS justify-content of an alignment: start and end are the flex ends, centre is centre. */
const justifyOf = side => (side === 'center' ? 'center' : `flex-${side}`);

/** The JSX value of a primaryAlign writer's data attribute: a boolean prop picks end or start; an enum prop looks its option up in its value map. */
function alignExprOf(writer) {
    if (!writer.values) {
        const { true: on, false: off } = NODE_FIELDS.frame[writer.field].values;
        return `${writer.prop} ? "${on}" : "${off}"`;
    }
    const entries = Object.entries(writer.values).map(([option, value]) => `"${option}": "${value}"`).join(', ');
    return `{${entries}}[${writer.prop}]`;
}

/** A camelCase name as kebab-case (the custom properties and data attributes a prop is written as). */
const kebabCase = name => name.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`);
import { rootLayoutOf, labelLayoutOf, flexOf, flowSizing, fillShareCount, rootClassWidth } from './layout.js';
import { labelEntryOf } from './layers.js';
import { managedContainerLayer, managedTextLayer, orbitCentre } from './template-master.js';
import { modeOfStyleKey } from './variant-style.js';
import { boxLayerIdsOf } from './box-between.js';

// Motion (P0, docs/prioritas-p0-p3.md §3.2): the global Motion Duration and Motion Easing variables, written once per stylesheet
// that reads them as :root custom properties (motionRootCss). The click wave keeps its own antd timing: it is not a P0 variable.
const MOTION_VARIABLES = [
    ['Motion Duration', 'duration-fast'], ['Motion Duration', 'duration-base'], ['Motion Duration', 'duration-slow'],
    ['Motion Easing', 'easing-out'], ['Motion Easing', 'easing-in-out'], ['Motion Easing', 'easing-linear'],
];
/** The z-index layers of the Z-index collection (docs/prioritas-p0-p3.md §3.1), read as :root custom properties (zRootCss) by the rules that stack above the page. */
const Z_VARIABLES = ['z-dropdown', 'z-popover', 'z-drawer', 'z-modal', 'z-toast', 'z-tooltip'];
const FOCUS_TRANSITION = 'outline-color var(--motion-duration-base) var(--motion-easing-out), outline-offset var(--motion-duration-base) var(--motion-easing-out)';
// Wave spread lands at 20% of the 2s opacity leg (0.4s), motionEaseOutCirc; the colour comes from the wave-color token.
const WAVE_KEYFRAMES = 'midas-wave';
const WAVE_ANIMATION = 'midas-wave 2s cubic-bezier(0.08, 0.82, 0.17, 1)';
export const WAVE_SPREAD = '6px';
const WAVE_START_OPACITY = 0.2;
/** The custom property the wave ring reads its colour from: set on each template's ring, read by the one shared keyframes. */
const WAVE_COLOR_VAR = '--midas-wave-color';
// A part declared `spin` turns about its centre; the arc it draws is what shows the turn.
export const SPIN_KEYFRAMES = 'midas-spin';
export const SPIN_ANIMATION = `${SPIN_KEYFRAMES} 1s linear infinite`;
/** A spin with its own duration and easing: `spin: { seconds, easing? }` on an anatomy frame or a part (antd's holder turns in 1.2 seconds, linear; SpinThatShit's dot ring eases in and out); `spin: true` is the default turn. */
export const spinAnimation = spin => (typeof spin === 'object' ? `${SPIN_KEYFRAMES} ${spin.seconds}s ${spin.easing ?? 'linear'} infinite` : SPIN_ANIMATION);
/** A dot of a spinner pulses its opacity (antd's dot-pulse, scale fixed at 0.75): the keyframes are in the stylesheet of a template with such a part; each dot starts `delayMs` after the first. */
export const PULSE_KEYFRAMES = 'midas-pulse';
/** A ring of a spinner scales up and fades out (antd-free: the SpinThatShit ring), `delayMs` after the first. Keyframes in the stylesheet of a template with such a part. */
export const SCALE_KEYFRAMES = 'midas-scale';
export const scaleAnimation = delayMs => `${SCALE_KEYFRAMES} 1s ease-out ${delayMs}ms infinite`;
export const pulseAnimation = delayMs => `${PULSE_KEYFRAMES} 1s linear ${delayMs}ms infinite alternate`;
/** A part that loops its own properties (SpinThatShit loaders 08 and 12): `loop: { seconds, easing?, delayMs?, alternate?, frames: [{ at, props }] }`, `at` a percentage, `props` CSS declarations. Keyframes are in the stylesheet, named by template and part. */
export const loopKeyframes = (templateId, partId) => `midas-loop-${templateId}-${partId}`;
export const loopAnimation = (templateId, partId, loop) => `${loopKeyframes(templateId, partId)} ${loop.seconds}s ${loop.easing ?? 'linear'} ${loop.delayMs ?? 0}ms infinite${loop.alternate ? ' alternate' : ''}`;

/** The DOM handler each schema event is written to. */
const DOM_EVENT = { onClick: 'onClick', onHover: 'onMouseEnter', onFocus: 'onFocus', onBlur: 'onBlur' };

/** The elements that have a `disabled` attribute. */
const DISABLEABLE = new Set(['button', 'input', 'select', 'textarea', 'fieldset', 'optgroup', 'option']);

/**
 * The CSS pseudo-class a state is written as. A root with no `disabled` attribute says it disabled with aria-disabled, so its disabled state selects on that.
 * @param {any} template
 * @param {string} state
 */
const pseudoOf = (template, state) => (state === template.element.disabledState && !DISABLEABLE.has(template.element.tag) ? '[aria-disabled="true"]' : template.statePseudo[state]);

/** The disabled pseudo-class of a template, or '' when it declares no disabled state (a non-interactive one). */
const disabledPseudoOf = template => (template.element.disabledState === undefined ? '' : pseudoOf(template, template.element.disabledState));

/** The pseudo-classes of the inert states (read only): a state that blocks the interaction without the disabled attribute. */
const inertPseudosOf = template => Object.entries(template.persistentStates).filter(([, def]) => def.inert === true).map(([state]) => template.statePseudo[state]);

/** `:not(<disabled>)` for the interaction rules, inert states included, or '' when the template has no disabled state. */
const notDisabledOf = template => (disabledPseudoOf(template) ? [`:not(${disabledPseudoOf(template)})`, ...inertPseudosOf(template).map(p => `:not(${p})`)].join('') : '');

/** The disabled attribute's value: the disabled prop alone. An inert state (read only) is not the disabled attribute; it is its own selector. */
const disabledAttrOf = template => {
    const off = template.element.disabledState;
    return off === undefined || !template.persistentStates[off] ? '' : template.persistentStates[off].prop;
};

/** The props that turn the disabled state on (its own prop and each alias of it), joined for a condition; '' when the template has no disabled state. */
const disabledPropsOf = template => {
    const off = template.element.disabledState;
    if (off === undefined || !template.persistentStates[off]) return '';
    const own = template.persistentStates[off].prop;
    return Object.values(template.persistentStates).filter(def => def.prop === own || def.as === off).map(def => def.prop).join(' || ');
};

/** The DOM handler type each schema event is typed with in a .tsx (the element type fills the generic). */
const EVENT_TYPE = { onClick: 'MouseEventHandler', onHover: 'MouseEventHandler', onFocus: 'FocusEventHandler', onBlur: 'FocusEventHandler' };

/** The React attribute type and the element type of a template's root tag: a few tags by name, any other as the DOM's own element type for that tag. */
const ELEMENT_TYPES = { button: ['ButtonHTMLAttributes', 'HTMLButtonElement'], input: ['InputHTMLAttributes', 'HTMLInputElement'], div: ['HTMLAttributes', 'HTMLDivElement'], span: ['HTMLAttributes', 'HTMLSpanElement'] };

/**
 * The content slots of a template as the props they become in the generated component: one slot is `children`, several keep their schema id.
 * @param {import('../templates/schema.js').TemplateSchema} template
 * @returns {{ prop: string, slot: any }[]}
 */
const slotPropsOf = template => (template.slots ?? []).map(slot => ({ prop: template.slots.length === 1 ? 'children' : slot.id, slot }));
/** A box whose items get separators between them (a Breadcrumb's) is a list: its container is an `ol` and each item an `li`. */
const betweenBoxOf = template => slotPropsOf(template).some(p => p.slot.between);

/**
 * The JSX of one content slot: its element (class <template>-<slot>) around the prop's content. A slot the props show while they hold is drawn exactly while its
 * condition holds; the rest draw while filled, or always with showEmpty.
 * @param {any} template
 * @param {string} prop
 * @param {any} slot
 * @returns {string}
 */
function contentSlotJsx(template, prop, slot) {
    const element = `<div className="${template.id}-${slot.id}">{${prop}}</div>`;
    const guard = `filled(${prop})`;
    if (slot.shownWhen !== undefined) return `{(${shownJsx(slot.shownWhen)}) && ${element}}`;
    return slot.showEmpty === true ? element : `{${guard} && ${element}}`;
}

/**
 * The image props of a template, each of which gets a `<prop>Fit` prop in the export: an instance says how its own picture sits (fill, fit or tile); one that says nothing keeps what
 * the main component's fill holds. The export is code, so an instance's own fit is a prop, as its source is.
 * @param {any} template
 * @returns {string[]}
 */
function imageTileBases(template, master, childrenOf) {
    return fieldWritersOf(template).filter(w => w.field === 'imageFill').map(w => {
        const layer = w.key === 'root' ? master : childrenOf(master.id).find(c => c.behavior?.group === w.key || c.behavior?.slot === w.key);
        const f = layer?.fills?.find(x => x.type === 'image');
        return { prop: w.prop, iw: f?.iw, ih: f?.ih, scale: f?.scale || 1 };
    });
}

/** The video element of a video prop: Figma's Autoplay, Loop and Sound (autoplay and loop default on, sound off); muted and playsInline are the HTML translation that lets autoplay work. */
function videoJsx(prop) {
    return `<video src={${prop}Video} autoPlay={${prop}Autoplay ?? true} loop={${prop}Loop ?? true} muted={!${prop}Sound} playsInline />`;
}

function imageFitPropsOf(template) {
    return [...new Set(fieldWritersOf(template).filter(w => w.field === 'imageFill').map(w => w.prop))];
}

/**
 * The surface layers that take a whole-fill override: the root and every anatomy frame. Each gets a `<key>Fill` prop holding a complete CSS background
 * (a gradient, a pattern tile shorthand, an image url or a solid); an instance that says nothing keeps the main component's fill.
 * @param {any} template
 * @returns {string[]}
 */
/** A per-instance gradient override: stops, positions, alpha and the handle transform, as the canvas holds them. */
const GRADIENT_STRUCT = `{ type?: 'linear' | 'radial' | 'angular' | 'diamond'; angle?: number; stops?: { pos: number; color: string; alpha?: number }[]; handles?: { a?: { x: number; y: number }; b?: { x: number; y: number }; c?: { x: number; y: number } } }`;
/** A per-instance pattern override: the runtime tile source with its tile type, scale, spacing, alignment and natural size. */
const PATTERN_STRUCT = `{ source?: string; tileType?: 'RECTANGULAR' | 'HORIZONTAL_HEXAGONAL' | 'VERTICAL_HEXAGONAL'; scale?: number; spacingX?: number; spacingY?: number; align?: string; iw?: number; ih?: number }`;

/**
 * The source text of a function the export embeds. Function.prototype.toString returns the text with the line endings of the file
 * it was read from, so a Windows checkout (CRLF) would write a different export than a Linux one: the text is always LF.
 * @param {Function} fn
 * @returns {string}
 */
const sourceOf = fn => fn.toString().replace(/\r\n/g, '\n');

/**
 * The standalone serializers the component carries. A template without slots is an untyped .jsx, so its copy is the plain JavaScript;
 * a typed .tsx gets the same functions with the params annotated (strict), the struct types, and the alignment lookup through a string record.
 * @param {boolean} typed
 * @returns {string[]}
 */
function fillHelpers(typed) {
    if (!typed) return [sourceOf(gradientLayerOf), '', sourceOf(patternLayerOf), ''];
    const gradient = sourceOf(gradientLayerOf)
        .replace('function gradientLayerOf(g) {', 'function gradientLayerOf(g: GradientFill | undefined): string | undefined {')
        .replace('(c, a) =>', '(c: string, a: number | undefined) =>');
    const pattern = sourceOf(patternLayerOf)
        .replace('function patternLayerOf(p) {', 'function patternLayerOf(p: PatternFill | undefined): string | undefined {')
        .replace('(x, y) =>', '(x: number, y: number) =>')
        .replace("= { 'top-left'", "= ({ 'top-left'")
        .replace("}[p.align || ''] || '0 0';", "} as Record<string, string>)[p.align || ''] || '0 0';");
    return [`type GradientFill = ${GRADIENT_STRUCT};`, '', gradient, '', `type PatternFill = ${PATTERN_STRUCT};`, '', pattern, ''];
}
function fillSurfaceKeys(template) {
    return ['root', ...template.anatomy.filter(s => s.kind === 'frame').map(s => s.id)];
}

/**
 * A per-instance gradient struct as one CSS background layer: the same shapes the one pure gradient function draws (a plain linear gradient is CSS;
 * angular is conic from its axis; a handled or many-stop linear, radial or diamond is an SVG gradient in the layer's unit space), so the export draws
 * what the canvas holds. Emitted into the component source (the export is standalone); unit tests call it directly against the canvas strings.
 * @param {{ type?: string, angle?: number, stops?: { pos: number, color: string, alpha?: number }[], handles?: { a?: { x: number, y: number }, b?: { x: number, y: number }, c?: { x: number, y: number } } } | undefined} g
 * @returns {string | undefined}
 */
export function gradientLayerOf(g) {
    if (!g) return undefined;
    const stops = [...(g.stops || [])].sort((a, b) => a.pos - b.pos);
    const list = stops.length >= 2 ? stops : [{ pos: 0, color: '#d9d9d9' }, { pos: 1, color: '#ffffff' }];
    const alpha = (c, a) => (a === undefined || a >= 1 ? c : /^#[0-9a-f]{6}$/i.test(c) ? `${c}${Math.round(a * 255).toString(16).padStart(2, '0')}` : `color-mix(in srgb, ${c} ${Math.round(a * 100)}%, transparent)`);
    const css = list.map(s => `${alpha(s.color, s.alpha)} ${Math.round(s.pos * 10000) / 100}%`).join(', ');
    const plain = list.map(s => alpha(s.color, s.alpha)).join(', ');
    const type = g.type || 'linear';
    if (type === 'linear' && list.length <= 2 && !g.handles && !list.some(s => (s.alpha ?? 1) < 1)) return `linear-gradient(${(g.angle ?? 90) + 90}deg, ${plain})`;
    if (type === 'angular') {
        const a = g.handles?.a ?? { x: 0.5, y: 0.5 }, b = g.handles?.b ?? { x: 1, y: 0.5 };
        const from = Math.round((Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI + 90) * 100) / 100;
        return `conic-gradient(from ${from}deg at ${Math.round(a.x * 10000) / 100}% ${Math.round(a.y * 10000) / 100}%, ${css})`;
    }
    const svgStops = list.map(s => `<stop offset="${s.pos}" stop-color="${s.color}"${(s.alpha ?? 1) < 1 ? ` stop-opacity="${s.alpha}"` : ''}/>`).join('');
    const a = type === 'linear' ? g.handles?.a ?? { x: 0, y: 0.5 } : g.handles?.a ?? { x: 0.5, y: 0.5 };
    const b = type === 'linear' ? g.handles?.b ?? { x: 1, y: 0.5 } : g.handles?.b ?? { x: 1, y: 0.5 };
    const c = g.handles?.c ?? { x: 0.5, y: 1 };
    const gradient = type === 'linear'
        ? `<linearGradient id="g" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}">${svgStops}</linearGradient>`
        : `<radialGradient id="g" cx="0" cy="0" r="${type === 'diamond' ? 1.2 : 1}" gradientTransform="matrix(${b.x - a.x} ${b.y - a.y} ${c.x - a.x} ${c.y - a.y} ${a.x} ${a.y})">${svgStops}</radialGradient>`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1" preserveAspectRatio="none"><defs>${gradient}</defs><rect x="-1000" y="-1000" width="2001" height="2001" fill="url(#g)"/></svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 0 0 / 100% 100% no-repeat`;
}

/**
 * A per-instance pattern struct as one CSS background layer: one SVG tile repeated at its tile size (the recorded natural size times the scale,
 * stepped by the spacing percentages, a doubled row or column for the hexagonal types), positioned by the 9-point alignment; without a natural size the raw picture repeats at the
 * scale. The same numbers the canvas tile loop and the one pure pattern function read. Emitted into the component source; unit tests call it directly.
 * @param {{ source?: string, tileType?: string, scale?: number, spacingX?: number, spacingY?: number, align?: string, iw?: number, ih?: number } | undefined} p
 * @returns {string | undefined}
 */
export function patternLayerOf(p) {
    if (!p || !p.source) return undefined;
    const scale = p.scale || 1;
    const position = { 'top-left': '0% 0%', top: '50% 0%', 'top-right': '100% 0%', left: '0% 50%', center: '50% 50%', right: '100% 50%', 'bottom-left': '0% 100%', bottom: '50% 100%', 'bottom-right': '100% 100%' }[p.align || ''] || '0 0';
    const src = String(p.source).replace(/"/g, '%22');
    if (p.iw && p.ih) {
        const tileW = Math.round(p.iw * scale * 100) / 100, tileH = Math.round(p.ih * scale * 100) / 100;
        const stepX = Math.round(tileW * (1 + (p.spacingX || 0) / 100) * 100) / 100, stepY = Math.round(tileH * (1 + (p.spacingY || 0) / 100) * 100) / 100;
        const hex = p.tileType === 'HORIZONTAL_HEXAGONAL', vex = p.tileType === 'VERTICAL_HEXAGONAL', W = vex ? stepX * 2 : stepX, H = hex ? stepY * 2 : stepY;
        const img = (x, y) => `<image href="${src}" x="${x}" y="${y}" width="${tileW}" height="${tileH}"/>`;
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${hex ? img(0, 0) + img(stepX / 2, stepY) : vex ? img(0, 0) + img(stepX, stepY / 2) : img(0, 0)}</svg>`;
        return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${position} / ${Math.round(W * 100) / 100}px ${Math.round(H * 100) / 100}px repeat`;
    }
    const size = scale !== 1 ? ` / ${Math.round(scale * 10000) / 100}%` : '';
    return `url("${src}") ${position}${size} repeat`;
}

/** The TypeScript type of a schema prop: a variable prop is the mode id string, a literal its type, an enum its union, an icon a ReactNode. */
const typeOfProp = def => def.source === 'variable' ? 'string' : def.type === 'enum' ? def.options.map(o => JSON.stringify(o).replace(/"/g, "'")).join(' | ')
    : def.type === 'number' ? (def.default === null ? 'number | null' : 'number') : def.type === 'iconComponent' ? 'ReactNode' : def.type === 'image' ? 'string' : def.type;

/** The props type and the imports of a slotted component (the conventions of play-from-tsx.md 2.1). */
/** The React hooks an export calls: a local state (a dismiss press, a toggle state) and a key listener (a dismiss key). Order as the import lists them. */
/** A popup that listens for keys and moves focus through its options (not a hover, not a flow popup). */
const popupKeys = p => !p.openOn && !p.flow;
/** A popup whose box the export measures or listens around: it needs the root's ref (a hover popup only when it is placed). */
const popupRef = p => !p.flow && (!p.openOn || p.placement !== undefined);

function reactHooksOf(template) {
    const hooks = [];
    if ((template.press ?? []).some(p => p.dismiss || p.toggleState) || toggleStatesOf(template).length || dismissKeyOf(template)) hooks.push('useState');
    if (dismissKeyOf(template) || (template.popups ?? []).some(p => !p.flow)) hooks.push('useEffect');
    if ((template.popups ?? []).some(popupRef)) hooks.push('useRef');
    return hooks;
}

/**
 * The popups of a template in the export: a ref on the root, and per popup a listener that closes it on a pointer-down outside the root, on Escape, and on a
 * pick (a click in the box, when closeOnPick), and moves the focus through the box's children with the arrows and picks with Enter. The same rules as popup.js in
 * Play, read from the schema. Listeners exist only while the popup's state is on.
 */
/**
 * The lines that place an open popup box in the export, as popup.js does in Play: `auto` takes the side with room (the box's `data-popup-side`, which the stylesheet reads), and
 * every placement is shifted back into the window by the CSS `translate` (it does not meet the `transform` that centres the box).
 */
function placeLines(template, popup) {
    const box = popupBoxSelector(template, popup);
    return [
        `    const placed = root?.querySelector("${box}") as HTMLElement | null;`,
        '    if (placed) {',
        '      if (root?.getAttribute("data-popup-placement") === "auto") { const rr = root.getBoundingClientRect(); const below = window.innerHeight - rr.bottom; placed.setAttribute("data-popup-side", below >= placed.getBoundingClientRect().height || below >= rr.top ? "below" : "above"); }',
        '      placed.style.translate = "";',
        '      const r = placed.getBoundingClientRect();',
        '      const dx = r.left < 0 ? -r.left : r.right > window.innerWidth ? window.innerWidth - r.right : 0;',
        '      const dy = r.top < 0 ? -r.top : r.bottom > window.innerHeight ? window.innerHeight - r.bottom : 0;',
        '      if (dx || dy) placed.style.translate = dx + "px " + dy + "px";',
        '    }',
    ];
}

function popupLinesOf(template) {
    const popups = template.popups ?? [];
    if (!popups.length) return [];
    const lines = popups.some(popupRef) ? ['  const rootRef = useRef(null);'] : [];
    for (const popup of popups) {
        if (popup.flow) continue;
        const state = popup.state;
        const setter = `set${state[0].toUpperCase()}${state.slice(1)}`;
        // A hover popup (a Tooltip's bubble) is shown by the root's pointer and focus handlers; only Escape closes it here.
        if (popup.openOn) {
            lines.push('  useEffect(() => {', `    if (!${state}) return;`, ...(popup.placement !== undefined ? ['    const root = rootRef.current;', ...placeLines(template, popup)] : []), `    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") ${setter}(false); };`, '    document.addEventListener("keydown", onKey);', '    return () => document.removeEventListener("keydown", onKey);', `  }, [${state}]);`);
            continue;
        }
        const box = popupBoxSelector(template, popup);
        // The trigger that opens the box: focus returns to it when the box closes by a key or a pick.
        const trigger = `.${template.id}-${(template.press ?? []).find(p => p.toggleState === state).slot}`;
        lines.push(
            '  useEffect(() => {',
            `    if (!${state}) return;`,
            '    const root = rootRef.current;',
            `    const boxEl = () => root?.querySelector("${box}");`,
            ...(popup.placement !== undefined ? placeLines(template, popup) : []),
            // Options take focus by script, not in the tab order; opening moves the focus to the selected (else the first enabled) option.
            '    const options = [...(boxEl()?.children ?? [])];',
            '    for (const c of options) c.setAttribute("tabindex", "-1");',
            '    (options.find(c => c.getAttribute("aria-selected") === "true") ?? options.find(c => !c.hasAttribute("aria-disabled")))?.focus();',
            `    const onDown = (e) => { if (!root?.contains(e.target)) ${setter}(false); };`,
            '    const onKey = (e) => {',
            `      if (e.key === "Escape") { ${setter}(false); root?.querySelector("${trigger}")?.focus(); return; }`,
            '      const list = [...(boxEl()?.children ?? [])];',
            '      const at = list.indexOf(document.activeElement);',
            '      if (["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) { e.preventDefault(); const to = nextOption(at, e.key, list.map(c => !c.hasAttribute("aria-disabled"))); if (to >= 0) list[to].focus(); return; }',
            `      if (e.key === "Enter" && at >= 0 && !list[at].hasAttribute("aria-disabled")) { e.preventDefault(); list[at].click(); }`,
            '    };',
            `    const onPick = (e) => { if (${popup.closeOnPick === true}) { ${setter}(false); root?.querySelector("${trigger}")?.focus(); } };`,
            '    document.addEventListener("pointerdown", onDown);',
            '    document.addEventListener("keydown", onKey);',
            '    boxEl()?.addEventListener("click", onPick);',
            '    return () => {',
            '      document.removeEventListener("pointerdown", onDown);',
            '      document.removeEventListener("keydown", onKey);',
            '      boxEl()?.removeEventListener("click", onPick);',
            '    };',
            `  }, [${state}]);`,
        );
    }
    return lines;
}

function propsTypeOf(template, name, elementType, attrType) {
    const lines = [];
    for (const [prop, def] of Object.entries(template.props)) lines.push(`  ${prop}?: ${typeOfProp(def)};`);
    for (const event of template.events) lines.push(`  ${event.name}?: ${EVENT_TYPE[event.name]}<${elementType}>;`);
    for (const { prop } of slotPropsOf(template)) lines.push(`  ${prop}?: ReactNode;`);
    // The calendar's arrows and title report their action to the host.
    if ((template.press ?? []).some(p => p.calendar !== undefined)) lines.push("  onCalendar?: (action: 'prev' | 'next' | 'view') => void;");
    if ((template.press ?? []).some(p => p.clear)) lines.push('  onClear?: () => void;');
    for (const prop of imageFitPropsOf(template)) lines.push(`  ${prop}Fit?: 'fill' | 'fit' | 'crop' | 'tile';`);
    for (const prop of imageFitPropsOf(template)) lines.push(`  ${prop}Scale?: number;`);
    for (const prop of imageFitPropsOf(template)) lines.push(`  ${prop}Rotate?: number;`);
    for (const prop of imageFitPropsOf(template)) lines.push(`  ${prop}Filter?: string;`);
    for (const prop of imageFitPropsOf(template)) lines.push(`  ${prop}Crop?: { x?: number; y?: number; zoom?: number };`);
    for (const key of fillSurfaceKeys(template)) lines.push(`  ${key}Fill?: string;`);
    for (const prop of imageFitPropsOf(template)) lines.push(`  ${prop}Video?: string;`, `  ${prop}Autoplay?: boolean;`, `  ${prop}Loop?: boolean;`, `  ${prop}Sound?: boolean;`);
    for (const key of fillSurfaceKeys(template)) lines.push(`  ${key}Gradient?: ${GRADIENT_STRUCT};`);
    for (const key of fillSurfaceKeys(template)) lines.push(`  ${key}Pattern?: ${PATTERN_STRUCT};`);
    lines.push('  className?: string;', '  style?: CSSProperties;');
    const own = [...Object.keys(template.props), ...imageFitPropsOf(template).flatMap(prop => [`${prop}Fit`, `${prop}Scale`, `${prop}Rotate`, `${prop}Filter`, `${prop}Video`, `${prop}Autoplay`, `${prop}Loop`, `${prop}Sound`, `${prop}Crop`]), ...fillSurfaceKeys(template).flatMap(key => [`${key}Fill`, `${key}Gradient`, `${key}Pattern`]), ...template.events.map(e => e.name), ...slotPropsOf(template).map(s => s.prop), 'children', 'className', 'style'];
    const omitted = [...new Set(own)].map(key => `'${key}'`).join(' | ');
    const used = ['CSSProperties', 'ReactNode', attrType, ...new Set(template.events.map(e => EVENT_TYPE[e.name]))];
    return [
        `import { ${['forwardRef', ...reactHooksOf(template)].join(', ')} } from 'react';`,
        `import type { ${[...new Set(used)].sort().join(', ')} } from 'react';`,
        `import './${name}.css';`,
        '',
        `export type ${name}Props = Omit<${attrType}<${elementType}>, ${omitted}> & {`,
        ...lines,
        '};',
        '',
    ];
}

/**
 * The component source for a template. Problems found on the way are pushed onto `problems`.
 * @param {import('../templates/schema.js').TemplateSchema} template
 * @param {string} name
 * @param {any[]} problems
 */
/**
 * The width an arc part exports at: the master's part layer when it names one, else the template default.
 * @param {any} master
 * @param {(id: string) => any[]} childrenOf
 * @returns {(part: any) => number}
 */
function partWidthOf(master, childrenOf) {
    return part => {
        const nodeWidth = childrenOf(master.id).find(c => c.behavior?.part === part.id)?.strokeWidth;
        return typeof nodeWidth === 'number' ? nodeWidth : part.arc.width;
    };
}

/**
 * The placeholder a control input exports: the prop plainly when no placeholder part exists, else while the value is empty
 * (and never while read-only: a read-only input shows its value, not the placeholder). Reads the control extras only.
 */
function placeholderCondition(template, control) {
    if (placeholderPartOf(template) === undefined) return control.placeholder;
    return `String(${control.value} ?? "") === ""${control.readonly ? ` && ${control.readonly} !== true` : ''} ? ${control.placeholder} : undefined`;
}

/** The name of the callback a press toggle reports to: `on<Prop>Change`. */
const toggleCallback = prop => `on${prop[0].toUpperCase()}${prop.slice(1)}Change`;

/** The click handler of a pressable glyph in the export: a toggle reports the next value, a step its direction; nothing while the control is disabled. */
function pressHandlerJsx(template, slot) {
    const entry = (template.press ?? []).find(p => p.slot === slot.id);
    if (!entry) return '';
    const disabled = disabledPropsOf(template);
    if (entry.copy !== undefined) return ` onClick={() => { ${disabled ? `if (!(${disabled})) { ` : '{ '}navigator.clipboard?.writeText(String(${entry.copy} ?? "")); onCopy?.(${entry.copy}); } }}`;
    if (entry.toggleState !== undefined) return ` onClick={() => { ${disabled ? `if (!(${disabled})) ` : ''}set${entry.toggleState[0].toUpperCase()}${entry.toggleState.slice(1)}(!${entry.toggleState}); }}`;
    if (entry.dismiss) return ` onClick={() => { ${disabled ? `if (!(${disabled})) { setDismissed(true); onClose?.(); }` : 'setDismissed(true); onClose?.();'} }}`;
    // A sort is Play only: the export has no sort state, so the glyph takes no handler (shortcut: export sort, when a sort state is wanted in code).
    if (entry.sort) return '';
    // The calendar's arrows and title report their action: the export draws the date its props say, so the host moves it (onCalendar('prev' | 'next' | 'view')).
    // A clear empties the picker's value: the export reports it to the host (onClear), which owns the value.
    if (entry.clear) return ` onClick={() => { onClear?.(); }}`;
    if (entry.calendar !== undefined) return ` onClick={() => { onCalendar?.("${entry.calendar}"); }}`;
    if (entry.resize) return ` onPointerDown={(e) => { ${disabled ? `if (${disabled}) return; ` : ''}const drag = startResizeDrag(e.currentTarget.closest("[data-field-box]"), e.clientY, (el) => getComputedStyle(el)); if (!drag) return; e.preventDefault(); const move = (m) => drag.move(m.clientY); const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); }; window.addEventListener("pointermove", move); window.addEventListener("pointerup", up); }}`;
    return entry.toggle !== undefined ? ` onClick={() => { ${disabled ? `if (!(${disabled})) ` : ''}${toggleCallback(entry.toggle)}?.(!${entry.toggle}); }}` : ` onClick={() => { ${disabled ? `if (!(${disabled})) ` : ''}onStep?.(${entry.step}); }}`;
}

/** `Input.Password = ...`: a sub-component is the component with some props fixed, as antd names them. */
function subcomponentLines(template, name) {
    return (template.subcomponents ?? []).flatMap(sub => ['', `${name}.${sub.name} = function ${sub.name}(props) {`, `  return <${name} {...props} ${Object.entries(sub.props).map(([key, value]) => `${key}=${JSON.stringify(value)}`).join(' ')} />;`, '};']);
}

/** The JSX of an overflow text: the limit and a plus above it, else the count (overflowLabel, as an expression of the props). */
function overflowJsx({ value, limit }) {
    return `{Number(${value}) > Number(${limit}) ? \`\${${limit}}+\` : (${value} ?? "")}`;
}

/** The counter of a slot that sits in a container: a span of its class showing the value's length (and the limit), while its condition holds. */
function counterJsx(template, slot) {
    const { value, max } = slot.text.counter;
    const limit = max ? '{' + max + ' != null ? ` / ${' + max + '}` : ""}' : '';
    return '{(' + shownJsx(slot.shownWhen) + ') && <span className="' + template.id + '-' + slot.id + '">{' + value + '.length}' + limit + '</span>}';
}

/** The element of a glyph slot: a span of the slot's class holding the definition's outline as an SVG, in currentColor. */
export const glyphJsx = (template, slot) => `<span className="${template.id}-${slot.id}"${pressHandlerJsx(template, slot)}><svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true"><path d="${glyphPathD(slot.glyph)}" fill="currentColor"${glyphFillRuleAttr(slot.glyph)} /></svg></span>`;

function componentSource(template, name, problems, partWidthOf = part => part.arc.width, tagMap = null, tileBases = []) {
    const params = Object.entries(template.props).filter(([, def]) => def.derived === undefined).map(([prop, def]) => (def.source === 'variable' ? prop : `${prop} = ${JSON.stringify(def.default)}`));
    for (const prop of imageFitPropsOf(template)) params.push(`${prop}Fit`, `${prop}Scale`, `${prop}Rotate`, `${prop}Filter`, `${prop}Video`, `${prop}Autoplay`, `${prop}Loop`, `${prop}Sound`, `${prop}Crop`);
    for (const key of fillSurfaceKeys(template)) params.push(`${key}Fill`, `${key}Gradient`, `${key}Pattern`);
    for (const event of template.events) {
        if (!DOM_EVENT[event.name]) problems.push({ event: event.name, reason: 'no-dom-event' });
        params.push(event.name);
    }
    // A pressable glyph reports its press: a toggle the next value of its prop, a step its direction.
    if (controlOf(template)?.number) params.push('onCommit');
    for (const entry of (template.press ?? []).filter(p => !p.resize && p.toggleState === undefined && p.calendar === undefined && !p.clear)) { const name = entry.toggle !== undefined ? toggleCallback(entry.toggle) : entry.dismiss ? 'onClose' : entry.copy !== undefined ? 'onCopy' : 'onStep'; if (!params.includes(name)) params.push(name); }
    if ((template.press ?? []).some(p => p.calendar !== undefined)) params.push('onCalendar');
    if ((template.press ?? []).some(p => p.clear)) params.push('onClear');
    if (dismissKeyOf(template) && !params.includes('onClose')) params.push('onClose');
    // A derived boolean (the value has reached a limit) is read from the others in the component, never passed in.
    // A `when` rule holds as its condition does; a limit rule reads its value against the limit.
    const derivedLines = Object.entries(template.props).filter(([, def]) => def.derived !== undefined).map(([prop, { derived }]) => derived.when !== undefined ? `  const ${prop} = ${shownJsx(derived.when)};` : `  const ${prop} = ${derived.limit} != null && Number(${derived.value}) ${derived.cmp === 'gte' ? '>=' : '<='} ${derived.limit} && String(${derived.value} ?? "") !== "";`);
    // A control that is a textarea for one kind and an input for the others is one element chosen by the props.
    // A dismiss press keeps the element in local state: it is drawn until the click, then not at all (the export has no exit motion).
    const dismisses = (template.press ?? []).some(p => p.dismiss) || dismissKeyOf(template) !== null;
    const dismissLines = dismisses ? ['  const [dismissed, setDismissed] = useState(false);'] : [];
    // The early return follows every hook: a hook after it would break the rules of hooks.
    const dismissExitLines = dismisses ? ['  if (dismissed) return null;'] : [];
    // A dismiss key holds a listener while the element is shown: the key takes it out and calls onClose, as its press does.
    const keyLines = dismissKeyOf(template) ? [`  useEffect(() => {`, `    const onKey = (e) => { if (e.key === '${dismissKeyOf(template).key}' && ${dismissKeyOf(template).prop} && !dismissed) { setDismissed(true); onClose?.(); } };`, `    document.addEventListener('keydown', onKey);`, `    return () => document.removeEventListener('keydown', onKey);`, `  }, [dismissed, ${dismissKeyOf(template).prop}, onClose]);`] : [];
    // A toggleState press keeps its interaction state local too: false until the click, flipped by it, with no prop and no callback.
    const toggleStates = toggleStatesOf(template);
    const localLines = [...toggleStates.map(s => `  const [${s}, set${s[0].toUpperCase()}${s.slice(1)}] = useState(${(template.press ?? []).find(p => p.toggleState === s)?.initial ?? 'false'});`), ...popupLinesOf(template)];
    const bases = tileBases;
    const tileSizeVar = (prop, scale) => { const b = bases.find(x => x.prop === prop); if (!b || b.iw == null) return `${Math.round((scale || 1) * 10000) / 100}%`; return `${Math.round(b.iw * (scale || 1))}px ${Math.round(b.ih * (scale || 1))}px`; };
    const controlLines = controlOf(template)?.multiline?.when ? [`  const Control = ${shownJsx(controlOf(template).multiline.when)} ? "textarea" : "input";`] : [];
    const slotted = (template.slots ?? []).length > 0;
    // The props that write a gap or a width reach the stylesheet as custom properties on the root (a width of none is not set); a layout is a data attribute.
    const varPairs = fieldWritersOf(template).filter(w => w.field === 'gap' || w.field === 'width').map(w => {
        const none = template.props[w.prop].default === null ? `${w.prop} == null ? undefined : ` : '';
        return `'--${template.id}-${w.prop}': ${none}\`\${${w.prop}}px\``;
    });
    // A picture reaches the stylesheet as a url() custom property (the export takes the source as a string), and a data attribute says it shows.
    for (const w of fieldWritersOf(template).filter(w => w.field === 'imageFill')) varPairs.push("'--" + template.id + '-' + w.prop + "': " + w.prop + ' ? `url("${' + w.prop + '}")` : undefined');
    for (const w of fieldWritersOf(template).filter(w => w.field === 'imageFill')) varPairs.push("'--" + template.id + '-' + w.prop + "-size': " + w.prop + "Scale != null ? tileSizeVar('" + w.prop + "', " + w.prop + "Scale) : undefined");
    for (const w of fieldWritersOf(template).filter(w => w.field === 'imageFill')) varPairs.push("'--" + template.id + '-' + w.prop + "-rotate': " + w.prop + "Rotate != null ? `${" + w.prop + "Rotate}deg` : undefined");
    for (const w of fieldWritersOf(template).filter(w => w.field === 'imageFill')) varPairs.push("'--" + template.id + '-' + w.prop + "-filter': " + w.prop + "Filter ?? undefined");
    for (const w of fieldWritersOf(template).filter(w => w.field === 'imageFill')) varPairs.push("'--" + template.id + '-' + w.prop + "-croppos': " + w.prop + "Crop ? `${Math.round(Math.max(0, Math.min(1, " + w.prop + "Crop.x ?? 0.5)) * 10000) / 100}% ${Math.round(Math.max(0, Math.min(1, " + w.prop + "Crop.y ?? 0.5)) * 10000) / 100}%` : undefined");
    for (const w of fieldWritersOf(template).filter(w => w.field === 'imageFill')) varPairs.push("'--" + template.id + '-' + w.prop + "-cropsize': " + w.prop + "Crop ? (((" + w.prop + "Crop.zoom || 1) === 1) ? 'cover' : `${Math.round((" + w.prop + "Crop.zoom || 1) * 10000) / 100}%`) : undefined");
    for (const key of fillSurfaceKeys(template)) varPairs.push(`'--${template.id}-${key}Fill': ${key}Fill ?? undefined`);
    // The share each ratio layer covers of the rail (ratio.js): the stylesheet takes it of the rail's width less the thumbs.
    for (const l of template.ratio?.layers ?? []) varPairs.push(`'--${template.id}-ratio-${l.layer}': String(ratioShare(${l.fromIf !== undefined ? `${l.fromIf} ? ${l.from} : ${template.ratio.min}` : template.ratio.min}, ${l.to}, ${template.ratio.min}, ${template.ratio.max}))`);
    for (const key of fillSurfaceKeys(template)) varPairs.push(`'--${template.id}-${key}-gradient': ${key}Gradient ? gradientLayerOf(${key}Gradient) : undefined`);
    for (const key of fillSurfaceKeys(template)) varPairs.push(`'--${template.id}-${key}-pattern': ${key}Pattern ? patternLayerOf(${key}Pattern) : undefined`);
    // A multiline control's rows reach the stylesheet as custom properties (the height is rows x line height + padding, see multilineRules).
    const ml = controlOf(template)?.multiline;
    if (ml) {
        varPairs.push(`'--${template.id}-${kebabCase(ml.rows)}': ${ml.rows}`);
        for (const key of [ml.minRows, ml.maxRows]) varPairs.push(`'--${template.id}-${kebabCase(key)}': ${ml.autoSize} && ${key} != null ? ${key} : undefined`);
    }
    // A line clamp reaches the stylesheet as its count (no count is no clamp).
    for (const w of fieldWritersOf(template).filter(w => w.field === 'maxLines')) varPairs.push(`'--${template.id}-${kebabCase(w.prop)}': ${w.prop} ?? undefined`);
    const varsExpr = varPairs.length ?`{ ${varPairs.join(', ')} }` : null;
    // Whatever turns the disabled state on: its own prop, and the prop of each state that is an alias of it (the Input's Read only).
    const disabledProp = disabledPropsOf(template);
    const disabledAttr = disabledAttrOf(template);
    const children = [];
    // The canvas frame parts (the spinner) are drawn as the canvas places them: before the first text layer. An arc is an SVG path
    // of the same geometry the canvas and Play draw, shown while its condition holds (at rest: the turn is Play's).
    const framePartJsx = (part, extra = '') => {
        // A part's condition is written as the template states it: a plain prop, or an all or any of them.
        const cond = shownJsx(part.shownWhen);
        const when = `{${part.shownWhen.all || part.shownWhen.any ? `(${cond})` : cond}${extra ? ` && ${extra}` : ''} && `;
        // A plain frame part (a dot) is a box the stylesheet draws from its display mapping: fill, radius and size.
        if (!part.arc) return `${when}<div className="${template.id}-${part.id}" />}`;
        const { size, start, sweep } = part.arc;
    // A user stroke width is the node's own: Play and the export draw it, so a width set by hand on the part layer wins over the template default.
    const width = partWidthOf(part);
        const node = { type: 'ellipse', w: size - width, h: size - width, arcStart: start, arcSweep: sweep, arcRatio: part.arc.ratio };
        const d = svgPathD(pathCommands(node), value => +value.toFixed(3));
        // The box is the part's icon size token (its display mapping), so the arc follows the Size; the stroke keeps its own width.
        const sizeToken = template.display?.[part.id]?.size;
        const box = sizeToken ? `style={{ width: "var(${cssVarOf(template.id, sizeToken)})", height: "var(${cssVarOf(template.id, sizeToken)})" }}` : `width={${size}} height={${size}}`;
        // A fill arc (no stroke width) is the sector itself, filled in the CSS colour; a stroked one is the outline of its sector.
        const paint = width === 0 ? 'fill="currentColor" stroke="none"' : `fill="none" stroke="currentColor" strokeWidth={${width}} vectorEffect="non-scaling-stroke"`;
        return `${when}(<svg className="${template.id}-${part.id}" ${box} viewBox="0 0 ${size} ${size}" aria-hidden="true"><path transform="translate(${width / 2} ${width / 2})" d="${d}" ${paint} /></svg>)}`;
    };
    const framed = canvasPartsOf(template).filter(part => part.kind === 'frame');
    // A part with a parent draws inside its container (the Switch spinner in the handle), never at the root.
    const rooted = framed.filter(part => !part.parent);
    const parented = part => framed.filter(p => p.parent === part);
    const ctl = controlOf(template);
    // The clear and the counter follow the input, as the canvas and Play order them: a text affix after the input comes after them.
    const countSlot = template.anatomy.find(s => s.text?.counter && !s.parent);
    const controlPartsJsx = () => [
        ...(ctl?.count ? ['{' + (countSlot?.shownWhen ? `(${shownJsx(countSlot.shownWhen)})` : ctl.count) + ' && <span className="' + template.id + '-count">{' + ctl.value + '.length}' + (ctl.maxlength ? '{' + ctl.maxlength + ' != null ? ` / ${' + ctl.maxlength + '}` : ' + "''" + '}' : '') + '</span>}'] : []),
    ];
    let framePlaced = false;
    let sidedAfterPlaced = false;
    const sidedAfter = rooted.filter(part => part.side).map(part => framePartJsx(part, `${part.side} === "end"`));
    const emitSlot = (slot, out) => {
        // A layer the box makes between its items (the separator, the ellipsis) is written by the box itself (betweenJsx), not here.
        if (boxLayerIdsOf(template).includes(slot.id)) return;
        if (slot.kind === 'text' || slot.kind === 'control') {
            // The counter is written after the control it counts (controlPartsJsx), which is where the anatomy puts it.
            if (slot.text?.counter) {
                // A counter in a container (the text area's footer) is written where its container is, with its own condition.
                if (slot.parent) out.push(counterJsx(template, slot));
                return;
            }
            if (!framePlaced && !slot.parent) { out.push(...rooted.filter(part => !part.side).map(part => framePartJsx(part)), ...rooted.filter(part => part.side).map(part => framePartJsx(part, `${part.side} !== "end"`))); framePlaced = true; }
            const isControl = controlOf(template)?.slot === slot.id;
            const control = controlOf(template);
            // An overflow text derives its text from its count and limit, so it needs no prop of its own.
            if (!textPropOfKey(template, slot.id) && !template.props[slot.id] && !isControl && !slot.text?.overflow && typeof slot.defaultText !== 'string') problems.push({ slot: slot.id, reason: 'no-prop' });
            // A control slot is an input holding the value prop (and the placeholder beside it), not a span.
            const label = control && control.slot === slot.id
                ? `<${control.multiline ? (control.multiline.when ? 'Control' : 'textarea') : 'input'} className="${template.id}-${slot.id}" ${control.number ? `defaultValue={${control.value}} key={${control.value}} data-committed={${control.value}}` : `value={${control.value}}`}${control.placeholder ? ` placeholder={${placeholderCondition(template, control)}}` : ''}${control.readonly ? ` readOnly={${control.readonly}}` : ''}${control.maxlength ? ` maxLength={${control.maxlength}}` : ''}${control.minlength ? ` minLength={${control.minlength}}` : ''}${control.maskUnless ? ` type={${control.maskWhen ? `(${shownJsx(control.maskWhen)}) && !${control.maskUnless}` : `!${control.maskUnless}`} ? "password" : undefined}` : ''}${control.multiline ? ` rows={${control.multiline.when ? `(${shownJsx(control.multiline.when)}) ? ${control.multiline.rows} : undefined` : control.multiline.rows}}` : ''}${control.number ? ` min={${control.number.min} ?? undefined} max={${control.number.max} ?? undefined} step={${control.number.step}} onBlur={(e) => { const next = commitNumber(e.target.value, e.target.dataset.committed ?? "", { min: ${control.number.min} ?? null, max: ${control.number.max} ?? null, precision: ${control.number.precision} ?? null }); e.target.value = next; e.target.dataset.committed = next; onCommit?.(next); }}` : ''} disabled={${disabledAttr}} />`
                : `<span className="${template.id}-${slot.id}">${slot.text?.overflow ? overflowJsx(slot.text.overflow) : typeof slot.defaultText === 'string' ? `{${JSON.stringify(slot.defaultText)}}` : `{${textPropOfKey(template, slot.id) ?? slot.id}}`}</span>`;
            // The control is always written: the input holds the value and the placeholder whether or not the canvas has a layer for them.
            out.push(isControl ? label : slot.shownWhen ? `{(${shownJsx(slot.shownWhen)}) && ${label}}` : slot.optional ? `{${slot.id} && ${label}}` : label);
            if (!sidedAfterPlaced && !slot.parent) { out.push(...sidedAfter); sidedAfterPlaced = true; }
            if (isControl) out.push(...controlPartsJsx());
        }
        else if (slot.kind === 'frame') emitContainer(slot, out);
        else if (slot.kind === 'glyph') {
            // A glyph is drawn from its definition, always: the stylesheet shows it while its state attribute is on (see glyphRules), so Play and the export need no layer.
            out.push(glyphJsx(template, slot));
        }
        else if (slot.kind === 'line') {
            // A rule is an empty element drawn by its border (see lineDecls); it exists while its condition holds.
            out.push(`{(${shownJsx(slot.shownWhen)}) && <span className="${template.id}-${slot.id}" />}`);
        }
        else if (slot.managed) {
            const defs = slotDefsOf(template, slot.id);
            if (!defs.length) problems.push({ slot: slot.id, reason: 'unsupported-slot' });
            else for (const def of defs) {
                const tests = placementsOfDef(template, def, slot.id).map(value => `${def.placement} === "${value}"`);
                const cond = tests.length === 1 ? tests[0] : tests.length ? `(${tests.join(' || ')})` : null;
                // A slot a canvas part replaces (the start icon while the spinner shows) is not drawn while that part shows.
                const replacedBy = [
                    ...canvasPartsOf(template).filter(part => part.replaces === slot.id).map(part => `${part.shownWhen.prop} !== true`),
                    ...canvasPartsOf(template).filter(part => part.side).flatMap(part => Object.entries(template.props[part.side].slots ?? {}).filter(([, mapped]) => [mapped].flat().includes(slot.id)).map(([value]) => `!(${part.shownWhen.prop} === true && ${part.side} === "${value}")`)),
                ];
                // An always-visible icon has no condition: its span is drawn bare (`{ && <span>}` is not JSX).
                const conds = [...(typeof def.show === 'string' ? [def.show] : def.show === undefined ? [] : [shownJsx(def.show)]), ...(def.hideWhenEmpty !== undefined ? [`${def.hideWhenEmpty} !== ''`] : []), ...(cond ? [cond] : []), ...replacedBy, ...(def.swap ? [swapCondJsx(def.swap)] : [])];
                const span = `<span className="${template.id}-${slot.id}">{${def.component}}</span>`;
                out.push(conds.length ? `{${conds.join(' && ')} && ${span}}` : span);
            }
        }
        else problems.push({ slot: slot.id, reason: 'unsupported-slot' });
    };
    // A conditional container draws only while its condition holds, like its text does.
    // The items of a box with separators between them (a Breadcrumb's): the separator before each item but the first, and while the overflow prop holds the
    // ellipsis after the first separator with the middle items hidden. The rule is betweenPlan's (box-between.js), written here as the component's own code.
    function betweenJsx({ prop, slot }) {
        const { between, overflow } = slot;
        const separator = `${between.kind} === "icon" ? ${between.icon} : <span className="${template.id}-${between.layer}">{${between.text}}</span>`;
        return [
            '{(() => {',
            `  const list = [${prop}].flat().filter(c => c !== null && c !== undefined && c !== false);`,
            `  const n = list.length, cut = ${overflow ? `${overflow.prop} && n >= 3` : 'false'}, out = [];`,
            '  list.forEach((item, i) => {',
            `    if (i > 0 && (!cut || i === 1 || i === n - 1)) out.push(<li key={"sep" + i}>{${separator}}</li>);`,
            ...(overflow ? [`    if (cut && i === 1) out.push(<li key="ellipsis"><span className="${template.id}-${overflow.layer}">{${JSON.stringify(overflow.text)}}</span></li>);`] : []),
            '    if (!(cut && i > 0 && i < n - 1)) out.push(<li key={i}>{item}</li>);',
            '  });',
            '  return out;',
            '})()}',
        ];
    }
    // A container is one element of the template's class around the slots that name it, in anatomy order; its layout is the box frame's own (see boxRules).
    function emitContainer(slot, out) {
        const inner = [];
        for (const child of template.anatomy.filter(c => c.parent === slot.id)) emitSlot(child, inner);
        for (const part of parented(slot.id)) inner.push(framePartJsx(part));
        // A content slot named by this container is drawn in it, after its anatomy layers (as Play draws it).
        for (const { prop, slot: content } of slotPropsOf(template).filter(p => p.slot.parent === slot.id)) inner.push(contentSlotJsx(template, prop, content));
        // A swap icon with no canvas layer is drawn from its component prop, like a managed slot's icon, gated by its show and its swap state.
        for (const def of swapDefsOf(template, slot.id)) {
            if (def.slot === undefined || template.anatomy.some(s => s.id === def.slot && s.managed)) continue;
            const conds = [...(typeof def.show === 'string' ? [def.show] : def.show === undefined ? [] : [shownJsx(def.show)]), swapCondJsx(def.swap)];
            inner.push(`{${conds.join(' && ')} && <span className="${template.id}-${def.slot}">{${def.component}}</span>}`);
        }
        // A container that is a content slot holds what its prop is given; with nothing given it draws its starting layers.
        for (const w of fieldWritersOf(template).filter(w => w.field === 'imageFill' && w.key === slot.id)) inner.unshift(`{${w.prop}Video && ${videoJsx(w.prop)}}`);
        const boxSlot = slotPropsOf(template).find(p => boxesOf(p.slot).includes(slot.id));
        const body = boxSlot?.slot.between ? betweenJsx(boxSlot) : boxSlot ? [`{${boxSlot.prop} ?? (<>`, ...inner, '</>)}'] : inner;
        const indented = body.map(line => line.split('\n').map(l => '  ' + l).join('\n')).join('\n');
        const tagName = boxSlot?.slot.between ? 'ol' : 'div';
        // A container a toggleState press names is focusable, as its Play element is (groupPressAttrsOf).
        const focusable = !boxSlot && (template.press ?? []).some(p => p.slot === slot.id && p.toggleState !== undefined) ? ' tabIndex={0} onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && e.target === e.currentTarget) { e.preventDefault(); e.currentTarget.click(); } }}' : '';
        const div = `<${tagName} className="${template.id}-${slot.id}"${pressHandlerJsx(template, slot)}${focusable}>\n${indented}\n</${tagName}>`;
        out.push(slot.shownWhen ? `{(${shownJsx(slot.shownWhen)}) && ${div}}` : div);
    }
    for (const slot of template.anatomy.filter(s => !s.parent)) {
        if (slot.kind !== 'frame') { emitSlot(slot, children); continue; }
        emitContainer(slot, children);
    }
    if (!framePlaced) children.push(...rooted.filter(part => !part.side).map(part => framePartJsx(part)));
    // A content slot is an element of the component, after the other layers in schema order: drawn when its prop holds something, always with showEmpty.
    for (const { prop, slot } of slotPropsOf(template).filter(p => p.slot.parent === undefined && !boxesOf(p.slot).length)) children.push(contentSlotJsx(template, prop, slot));
    for (const w of fieldWritersOf(template).filter(w => w.field === 'imageFill' && w.key === 'root')) children.unshift(`{${w.prop}Video && ${videoJsx(w.prop)}}`);
    const { attrs: tagAttrs, blockClickProps } = template.element;
    // An element whose tag follows a mode (a Title's level) is a local `Tag` read from the mode's id; any other has its fixed tag.
    const tag = tagMap ? 'Tag' : template.element.tag;
    const fixedTag = template.element.tag;
    const dims = variableProps(template).map(([prop]) => prop);
    const attrs = [
        ...Object.entries(tagAttrs).map(([key, value]) => `${key === 'tabindex' ? 'tabIndex' : key}="${value}"`),
        slotted ? `className={['${template.id}', className].filter(Boolean).join(' ')}` : `className="${template.id}"`,
        ...(slotted ? ['ref={ref}', varsExpr ? `style={{ ...${varsExpr}, ...style } as CSSProperties}` : 'style={style}'] : varsExpr ? [`style={${varsExpr}}`] : []),
        // A link has no href while it is disabled.
        ...(template.element.hrefProp ? [`href={${disabledProp ? `${disabledProp} ? undefined : ` : ''}${template.element.hrefUnless ? `${template.element.hrefUnless} ? undefined : ` : ''}${template.element.hrefProp} || undefined}`] : []),
        ...(template.interaction?.wave ? ['data-wave'] : []),
        ...(template.interaction?.wave && !template.events.some(event => event.name === 'onClick') ? ['onClick={(e) => { if (blocked) return; waveDown(e.currentTarget); }}'] : []),
        ...(template.interaction?.wave ? [`onAnimationEnd={(e) => { if (e.animationName === '${WAVE_KEYFRAMES}') e.currentTarget.removeAttribute('data-wave-on'); }}`] : []),
        ...dims.map(dim => `data-${dim}={${dim}}`),
        // A persistent state the stylesheet selects as an attribute (`[data-checked]`) is written from its prop.
        ...stateAttributesOf(template).map(({ attr, prop }) => `${attr}={${prop} || undefined}`),
        // A local interaction state is the root's own: written from the local, absent while false, so the stylesheet can follow it.
        ...toggleStatesOf(template).map(state => `${localAttrOf(state)}={${state} || undefined}`),
        ...((template.popups ?? []).some(popupRef) ? ['ref={rootRef}'] : []),
        // A hover popup opens on the pointer or the focus inside its root and closes when both leave.
        ...(template.popups ?? []).filter(p => p.openOn).flatMap(p => { const set = `set${p.state[0].toUpperCase()}${p.state.slice(1)}`; return [`onMouseEnter={() => ${set}(true)}`, `onMouseLeave={() => ${set}(false)}`, `onFocus={() => ${set}(true)}`, `onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) ${set}(false); }}`]; }),
        ...(popupPlacementOf(template) ? [`data-popup-placement={${popupPlacementOf(template).prop}}`] : []),
        // A toggle control says its state to assistive technology: true, false, or mixed while the state it clears holds.
        ...(template.toggle ? [`aria-${template.toggle.aria ?? 'checked'}={${template.toggle.clears ? `${template.toggle.clears} ? "mixed" : ` : ''}${template.toggle.prop} ? "true" : "false"}`] : []),
        ...(template.ratio?.double ? [`data-${kebabCase(template.ratio.double)}={${template.ratio.double} || undefined}`] : []),
        ...fieldWritersOf(template).filter(w => w.field === 'layout').map(w => `data-${w.prop}={${w.prop}}`),
        ...fieldWritersOf(template).filter(w => w.field === 'imageFill').map(w => `data-${w.prop}={${w.prop} ? "" : undefined}`),
        ...imageFitPropsOf(template).flatMap(prop => [`data-${prop}-fit={${prop}Fit}`, `data-${prop}-scale={${prop}Scale}`, `data-${prop}-rotate={${prop}Rotate}`, `data-${prop}-filter={${prop}Filter}`, `data-${prop}-video={${prop}Video}`, `data-${prop}-crop={${prop}Crop ? "" : undefined}`]),
        ...fillSurfaceKeys(template).map(key => `data-${key}Fill={${key}Fill}`),
        ...fillSurfaceKeys(template).map(key => `data-${key}-gradient={${key}Gradient ? "" : undefined}`),
        ...fillSurfaceKeys(template).map(key => `data-${key}-pattern={${key}Pattern ? "" : undefined}`),
        // The text styles are data attributes the stylesheet draws: italic, each decoration line, and a line clamp while it has a count.
        ...fieldWritersOf(template).filter(w => w.field === 'fontStyle' || w.flag !== undefined).map(w => `data-${kebabCase(w.prop)}={${w.prop} || undefined}`),
        ...fieldWritersOf(template).filter(w => w.field === 'textTruncate').map(w => `data-${kebabCase(w.prop)}={${w.prop} || undefined}`),
        ...(ml ? [`data-${kebabCase(ml.resize)}={${ml.resize}}`, `data-${kebabCase(ml.autoSize)}={${ml.autoSize} || undefined}`] : []),
        // A prop that aligns the row's content to the end says which end as a data attribute (a Switch's handle).
        ...fieldWritersOf(template).filter(w => w.field === 'primaryAlign').map(w => `data-${w.prop}-align={${alignExprOf(w)}}`),
        // A prop that aligns the row's content on the cross axis (top or centre) says which as a data attribute (an Alert with a description).
        ...fieldWritersOf(template).filter(w => w.field === 'counterAlign').map(w => `data-${w.prop}-cross={${alignExprOf(w)}}`),
        // Only some elements have a `disabled` attribute; any other root says it with aria-disabled (and the schema's state pseudo selects on it).
        ...(ctl || !disabledAttr ? [] : [DISABLEABLE.has(tag) ? `disabled={${disabledAttr}}` : `aria-disabled={${disabledAttr} || undefined}`]),
        // A root whose click a prop blocks says so, so the loading rule (see blockedRules) matches in Play and in the export alike.
        ...(blockClickProps.length ? ['data-blocked={blocked || undefined}'] : []),
        ...template.events.map(event => `${DOM_EVENT[event.name]}={${event.name === 'onClick' ? (template.interaction?.wave ? 'blocked ? undefined : (e) => { if (onClick) onClick(e); waveDown(e.currentTarget); }' : 'blocked ? undefined : onClick') : event.name}}`),
        ...(slotted ? ['{...rest}'] : []),
    ];
    const indent = (/** @type {string} */ text, /** @type {number} */ n) => text.split('\n').map(line => ' '.repeat(n) + line).join('\n');
    if (slotted) {
        const [attrType, elementType] = ELEMENT_TYPES[fixedTag] ?? ['HTMLAttributes', `HTMLElementTagNameMap['${fixedTag}']`];
        const slotParams = [...params, ...slotPropsOf(template).map(s => s.prop), 'className', 'style', '...rest'];
        const needsFilled = template.slots.some(slot => slot.showEmpty !== true);
        return [
            ...propsTypeOf(template, name, elementType, attrType),
            `export const ${name} = forwardRef<${elementType}, ${name}Props>(function ${name}({ ${slotParams.join(', ')} }, ref) {`,
            `  const blocked = ${blockClickProps.join(' || ') || 'false'};`,
            ...derivedLines,
            ...controlLines,
            ...dismissLines,
            ...keyLines,
            ...localLines,
            ...dismissExitLines,
            '  return (',
            `    <${tag}`,
            ...attrs.map(attr => `      ${attr}`),
            '    >',
            ...children.map(child => indent(child, 6)),
            `    </${tag}>`,
            '  );',
            '});',
            ...(template.interaction?.wave ? ['', 'function waveDown(el: (HTMLElement & { disabled?: boolean }) | null) {', "  if (!el || el.disabled) return;", "  el.removeAttribute('data-wave-on');", '  void el.offsetWidth;', "  el.setAttribute('data-wave-on', '');", '}'] : []),
            ...(needsFilled ? ['', 'function filled(node: ReactNode): boolean {', `  return Array.isArray(node) ? node.some(filled) : node !== undefined && node !== null && typeof node !== 'boolean' && node !== '';`, '}'] : []),
            ...(template.ratio ? ['', 'function ratioShare(from: number, to: number, min: number, max: number): number {', '  const at = (v: number) => (max - min > 0 && Number.isFinite(v) ? Math.min(1, Math.max(0, (v - min) / (max - min))) : 0);', '  return Math.max(0, at(to) - at(from));', '}'] : []),
            ...(template.popups ?? []).some(popupKeys) ? ['', sourceOf(nextOption).replace('function nextOption(current, key, enabled) {', 'function nextOption(current: number, key: string, enabled: boolean[]): number {')] : [],
            '',
            ...fillHelpers(true),
        ].join('\n');
    }
    return [
        ...(reactHooksOf(template).length ? [`import { ${reactHooksOf(template).join(', ')} } from 'react';`, ''] : []),
        ...(tagMap ? [`const TAGS = ${JSON.stringify(tagMap)};`, ''] : []),
        `export function ${name}({ ${params.join(', ')} }) {`,
        `  const blocked = ${blockClickProps.join(' || ') || 'false'};`,
        ...(tagMap ? [`  const Tag = TAGS[${template.element.tagBy.prop}] ?? ${JSON.stringify(template.element.tag)};`] : []),
        ...derivedLines,
        ...controlLines,
        ...dismissLines,
        ...keyLines,
        ...localLines,
        ...dismissExitLines,
        '  return (',
        `    <${tag}`,
        ...attrs.map(attr => `      ${attr}`),
        '    >',
        ...children.map(child => indent(child, 6)),
        `    </${tag}>`,
        '  );',
        '}',
        ...subcomponentLines(template, name),
        ...controlOf(template)?.number ? ['', `const commitNumber = ${sourceOf(commitNumber)};`] : [],
        ...(template.ratio ? ['', 'function ratioShare(from, to, min, max) {', '  const at = (v) => (max - min > 0 && Number.isFinite(v) ? Math.min(1, Math.max(0, (v - min) / (max - min))) : 0);', '  return Math.max(0, at(to) - at(from));', '}'] : []),
        ...(template.press ?? []).some(p => p.resize) ? ['', `const resizeLimits = ${sourceOf(resizeLimits)};`, `const resizeHeight = ${sourceOf(resizeHeight)};`, `const startResizeDrag = ${sourceOf(startResizeDrag)};`] : [],
        ...(template.interaction?.wave ? ['', 'function waveDown(el) {', "  if (!el || el.disabled) return;", "  el.removeAttribute('data-wave-on');", '  void el.offsetWidth;', "  el.setAttribute('data-wave-on', '');", '}'] : []),
        '',
        ...fillHelpers(false),
    ].join('\n');
}

/**
 * A style object as CSS declaration lines: camelCase names become kebab-case, in the object's order.
 * @param {Record<string, string>} style
 * @returns {string[]}
 */
const cssDecls = style => Object.entries(style).map(([prop, value]) => '  ' + prop.replace(/[A-Z]/g, c => '-' + c.toLowerCase()) + ': ' + value + ';\n');

/**
 * A `shownWhen` condition as a JSX expression over the component's props, the same test conditionHolds makes on the canvas.
 * @param {any} cond
 * @returns {string}
 */
/**
 * The JSX clause a swap def adds to its element's gate: the local state it swaps by, negated for the side shown while the state is off.
 * @param {{ by: string | object, is?: unknown }} swap
 */
function swapCondJsx(swap) {
    const shown = typeof swap.by === 'string' ? swap.by : shownJsx(swap.by);
    return swap.is === false ? (typeof swap.by === 'string' ? `!${shown}` : `!(${shown})`) : shown;
}

function shownJsx(cond) {
    if (cond.all) return cond.all.map(c => `(${shownJsx(c)})`).join(' && ');
    if (cond.any) return cond.any.map(c => `(${shownJsx(c)})`).join(' || ');
    if ('is' in cond) return `${cond.prop} === ${JSON.stringify(cond.is)}`;
    const text = `String(${cond.prop} ?? "")`;
    return cond.empty ? `${text} === ""` : `${text} !== ""`;
}

/**
 * One rule per node the display mapping styles from a token: each mapped property is written to its CSS property, reading the
 * token's custom property. Literal sources (width, text) are not CSS and are written by the component.
 * @param {import('../templates/schema.js').TemplateSchema} template
 */
/**
 * A box's four side widths as inset bands, one per side, each at its own width token: a template that maps every side width gets its bottom from the bottom
 * token, so a persistent state that swaps one side (a card tab's bottom edge) moves it. Null when the template maps fewer than four sides.
 * @param {any} template
 * @param {Record<string, string>} props the display mapping of the box
 * @returns {string | null}
 */
function sideBandsOf(template, props) {
    const sides = ['strokeTopWidth', 'strokeRightWidth', 'strokeBottomWidth', 'strokeLeftWidth'];
    if (!sides.every(s => props[s])) return null;
    const v = s => `var(${cssVarOf(template.id, props[s])})`, color = `var(${cssVarOf(template.id, props.stroke)})`;
    return [`inset 0 ${v('strokeTopWidth')} 0 0 ${color}`, `inset calc(-1 * ${v('strokeRightWidth')}) 0 0 0 ${color}`, `inset 0 calc(-1 * ${v('strokeBottomWidth')}) 0 0 ${color}`, `inset ${v('strokeLeftWidth')} 0 0 0 ${color}`].join(', ');
}

function rootBorderWidthOf(master) {
    return typeof master.strokeWidth === 'number' && master.strokeWidth > 0 ? master.strokeWidth : 0;
}
/**
 * Whether a root with no padding of its own draws its solid, uniform stroke as an inset outline: a border would add its width to the box, which the
 * canvas does not (its stroke takes no room), and the padding cannot compensate for a root that has none. Roots with padding keep the border.
 * @param {any} template
 * @param {any} master
 */
export function insetOutlineOf(template, master) {
    const root = template.display.root ?? {};
    return 'stroke' in root && !('shadow' in root) && !('paddingX' in root) && !('paddingY' in root) && lineStyleOf(master) === 'solid' && master.strokeSides === undefined && (rootBorderWidthOf(master) > 0 || stateSwaps(template, 'root', 'strokeWidth'));
}
function displayRules(template, master, childrenOf, geometry) {
    const tokens = Object.values(template.tokens).flat();
    const entry = labelEntryOf(master.id, childrenOf, master);
    // Every layer under the master with the frame that holds it, for the text part each display key draws from.
    const at = (id, parent) => (childrenOf(id) ?? []).flatMap(c => [{ node: c, parent }, ...at(c.id, c)]);
    const under = at(master.id, master);
    // A text part lays out from its own layer: only the value/label fills the row, the rest hug, as on the canvas
    // and in Play. A canvas part matches by marker, an affix text by name; a key with no layer keeps the label layout.
    // A managed text slot has no layer on the master: it lays out as the layer an instance gets (it fills when its slot says so, else it hugs).
    const managedEntry = key => {
        const slot = template.anatomy.find(s => s.id === key && s.managed && s.kind !== 'icon' && s.kind !== 'glyph');
        // A text in a container is laid out in that container (a Card's title in its row), not in the root.
        const holder = slot?.parent === undefined ? master : under.find(({ node: c }) => c.behavior?.group === slot.parent)?.node ?? managedBox(slot.parent) ?? master;
        return slot ? { node: managedTextLayer(template, key, resolveProps(template, {}), { id: key, parentId: master.id }), parent: holder } : undefined;
    };
    // A managed container has no layer on the master unless its condition holds at the sample props: it is laid out as the layer an instance gets.
    const managedBox = key => (template.anatomy.some(s => s.id === key && s.managed && s.kind === 'frame') ? managedContainerLayer(template, key, resolveProps(template, {}), { id: key, parentId: master.id }) : undefined);
    const entryFor = key => under.find(({ node: c }) => c.behavior?.part === key)
        ?? under.find(({ node: c }) => c.type === 'text' && c.name === key && !c.behavior?.part && !c.behavior?.slot)
        ?? managedEntry(key)
        ?? entry;
    return Object.entries(template.display).map(([key, props]) => {
        const kind = targetKindOf(template, key);
        // The root lays its label and its icon slots out like the canvas auto layout frame. Play draws the same rules
        // with display:flex (a real element in its parent's layout); the export is inline-flex so a hug Button keeps its
        // natural width. The label keeps its own width and alignment from its layer.
        const decls = kind === 'glyph' ? ['  display: block;\n', '  flex-shrink: 0;\n'] : key === 'root'
            ? ['  display: inline-flex;\n', '  box-sizing: border-box;\n', ...cssDecls(rootLayoutOf(master, 0)), ...(rootClassWidth(master) !== null ? [`  width: ${rootClassWidth(master)}px;\n`] : [])]
            : kind === 'text' ? cssDecls(labelLayoutOf(entryFor(key)?.node, entryFor(key)?.parent ?? master)) : [];
        // A container pinned to the right edge is out of the flow: it starts on the box's top border line (the padding box starts inside the border, so top is minus the border)
        // and its height is the box's height token, so it is as tall as the box at every Size mode.
        if (template.anatomy.find(s => s.id === key)?.edge === 'right') decls.push('  position: absolute;\n', `  top: calc(-1 * var(${cssVarOf(template.id, template.display.root.strokeWidth)}));\n`, '  right: 0;\n');
        // A lifted part (see LIFT_NODE) is out of its container's flow: centred across the container's size token and on the ring's middle (ringMiddleOffset). The container is the positioning box.
        const lifted = template.parts?.find(p => p.id === key && p.lift !== undefined);
        if (lifted) {
            const box = `var(${cssVarOf(template.id, template.display[lifted.parent].size)})`, self = `var(${cssVarOf(template.id, template.display[key].size)})`;
            if (lifted.lift.orbit) {
                const c = orbitCentre(lifted.lift.orbit);
                decls.push('  position: absolute;\n', `  left: calc(${box} * ${Number(c.x.toFixed(4))} - ${self} / 2);\n`, `  top: calc(${box} * ${Number(c.y.toFixed(4))} - ${self} / 2);\n`);
            } else decls.push('  position: absolute;\n', `  left: calc((${box} - ${self}) / 2);\n`, `  top: calc(${box} * ${(1 - lifted.lift.ring / 100) / 4} - ${self} / 2);\n`);
        }
        if (template.parts?.some(p => p.parent === key && p.lift !== undefined)) decls.push('  position: relative;\n');
        // A root that paints its first child on top (the master's Canvas stacking, as the canvas does) stacks its children by their place: a line under the tabs stays under the active tab.
        const stackKids = master.layoutReverseZ ? template.anatomy.filter(s => !s.parent) : [];
        if (stackKids.some(s => s.id === key)) decls.push('  position: relative;\n', `  z-index: ${stackKids.length - stackKids.findIndex(s => s.id === key)};\n`);
        // A template that clips its content (a Card's cover follows the rounded top) clips the root's children to its corners, as the canvas does.
        if (key === 'root' && template.clipsContent) decls.push('  overflow: hidden;\n');
        if (key === 'root' && template.outline) {
            // The outline width includes the border: the ring starts back at the border's inner edge (an inside stroke),
            // so the visible ring is the width minus the border with no gap. A border as wide as the outline leaves no ring.
            // Both widths resolve from the binding (see tokenValueOf): a null geometry means the token pass already
            // refused the export, and the CSS below is discarded with it.
            if (geometry.outline === null || geometry.border === null || geometry.outline <= geometry.border) decls.push('  outline: none;\n');
            else decls.push(`  outline: ${geometry.outline}px solid var(${cssVarOf(template.id, 'outline-color')});\n`, `  outline-offset: ${template.outline.offset - geometry.border}px;\n`);
            decls.push(`  transition: ${FOCUS_TRANSITION};\n`);
        }
        // A root with no focus ring of its own (Checkbox, Radio, Switch draw focus on the box border) must not show the browser's default one.
        if (key === 'root' && !template.outline) decls.push('  outline: none;\n');
        // An anchor has no underline of its own (the browser draws one): the underline prop draws it on the label.
        if (key === 'root' && template.element.hrefProp) decls.push('  text-decoration: none;\n');
        // A root that draws no border of its own (Switch is a button) must not show the browser's default button border.
        if (key === 'root' && !('stroke' in (template.display.root ?? {}))) decls.push('  border: 0;\n');
        // The root draws its own border, so the children sit inside the compensated padding.
        if (key === 'root' && 'stroke' in (template.display.root ?? {})) { const w = rootBorderWidthOf(master); const swapped = stateSwaps(template, 'root', 'strokeWidth');
        // A state that swaps the border width (the code span's border) makes it the token's value, read from its custom property, not the master's number.
        if (insetOutlineOf(template, master)) {
            // The stroke is an outline drawn inside the box: no layout room, and the width and colour tokens still reach it through the custom properties.
            const width = `var(${cssVarOf(template.id, template.display.root.strokeWidth)})`;
            decls.push(`  border-width: 0px;\n`, `  border-style: none;\n`, `  outline: ${width} solid var(${cssVarOf(template.id, template.display.root.stroke)});\n`, `  outline-offset: calc(-1 * ${width});\n`);
        }
        else decls.push(`  border-width: ${swapped ? `var(${cssVarOf(template.id, template.display.root.strokeWidth)})` : `${w}px`};\n`, `  border-style: ${w === 0 && !swapped ? 'none' : lineStyleOf(master)};\n`);
        decls.push(`  background-clip: border-box;\n`); }
        if (key === 'root' && (template.interaction?.wave || template.anatomy.some(s => s.corner) || 'stroke' in (template.display.root ?? {}))) decls.push('  position: relative;\n');
        // A box of the anatomy (a group frame) draws its own border the same way, from its own layer: its size includes the border.
        if (key !== 'root' && kind === 'frame' && 'stroke' in props) {
            const box = under.find(({ node: c }) => c.behavior?.group === key)?.node ?? managedBox(key) ?? master;
            const w = rootBorderWidthOf(box);
            const side = box.strokeSides;
            // A box with a stroke on one side only (the handler column's inline-start and the divider above the down half) draws that side as an inset shadow of the width token. The canvas draws it without taking room, so a child is laid out on the full box.
            const bands = side === undefined && lineStyleOf(box) === 'solid' && !('shadow' in props) ? sideBandsOf(template, props) : null;
            if (bands !== null) decls.push('  box-sizing: border-box;\n', `  box-shadow: ${bands};\n`, `  background-clip: border-box;\n`);
            else if (['left', 'top', 'right', 'bottom'].includes(side)) decls.push('  box-sizing: border-box;\n', `  box-shadow: ${sideShadowOf(side,`var(${cssVarOf(template.id, props.strokeWidth)})`, `var(${cssVarOf(template.id, props.stroke)})`)};\n`);
            // A solid box stroke is drawn inside as an inset shadow: a border would add its width to a hugging box, which the canvas does not (its stroke takes no room).
            else if (w > 0 && lineStyleOf(box) === 'solid' && !('shadow' in props)) decls.push('  box-sizing: border-box;\n', `  box-shadow: inset 0 0 0 var(${cssVarOf(template.id, props.strokeWidth)}) var(${cssVarOf(template.id, props.stroke)});\n`, `  background-clip: border-box;\n`);
            // A solid stroke on a box with a shadow: the shadow is its own declaration, so the stroke is an inside outline (no layout room, as the canvas has).
            else if (w > 0 && lineStyleOf(box) === 'solid') decls.push('  box-sizing: border-box;\n', '  border-width: 0px;\n', '  border-style: none;\n', `  outline: var(${cssVarOf(template.id, props.strokeWidth)}) solid var(${cssVarOf(template.id, props.stroke)});\n`, `  outline-offset: calc(-1 * var(${cssVarOf(template.id, props.strokeWidth)}));\n`, `  background-clip: border-box;\n`);
            else decls.push('  box-sizing: border-box;\n', `  border-width: ${w}px;\n`, `  border-style: ${w === 0 ? 'none' : lineStyleOf(box)};\n`, `  background-clip: border-box;\n`);
        }
        // A control slot draws as a native input: it owns text only, so the reset comes first and the
        // token-driven declarations below win for colour and font metrics. Generic: any template with a
        // `control` reads this path. Its width is its text's, as the canvas's hugging layer is: the value, or the placeholder while
        // the value is empty (field-sizing), not the browser's default width for an input.
        if (controlOf(template)?.slot === key) decls.push(
            '  field-sizing: content;\n',
            '  background: transparent;\n',
            '  border: none;\n',
            '  outline: none;\n',
            '  box-shadow: none;\n',
            '  padding: 0;\n',
            '  margin: 0;\n',
            '  border-radius: 0;\n',
            '  appearance: none;\n',
            '  font: inherit;\n',
        );
        // A managed icon slot is drawn in its colour token: the icon swapped into it draws with currentColor (the Play DOM sets the same colour
        // on the slot), so the colour is the slot's CSS colour, and the disabled state changes the token it reads.
        const iconDef = kind === 'icon' ? slotDefsOf(template, key)[0] : undefined;
        if (iconDef?.tokens?.colour !== undefined && tokens.includes(iconDef.tokens.colour)) decls.push(`  color: var(${cssVarOf(template.id, iconDef.tokens.colour)});\n`);
        if (iconDef?.cursor !== undefined) decls.push(`  cursor: ${iconDef.cursor};\n`);
        for (const [prop, source] of Object.entries(props)) {
            const { css, perMember } = NODE_PROPERTIES[kind][prop];
            if (!css || !tokens.includes(source)) continue;
            if (perMember) { for (const name of css) decls.push(`  ${name}: var(${cssVarOf(template.id, source)}-${name});\n`); continue; }
            for (const name of [css].flat()) { if (key === 'root' && (prop === 'paddingX' || prop === 'paddingY' || prop === 'paddingStart' || prop === 'paddingEnd')) { const bw = rootBorderWidthOf(master); if (stateSwaps(template, 'root', 'strokeWidth')) { decls.push(`  ${name}: max(0px, calc(var(${cssVarOf(template.id, source)}) - var(${cssVarOf(template.id, template.display.root.strokeWidth)})));\n`); continue; } if (bw > 0) { decls.push(`  ${name}: max(0px, calc(var(${cssVarOf(template.id, source)}) - ${bw}px));\n`); continue; } } decls.push(`  ${name}: var(${cssVarOf(template.id, source)});\n`); }
            // A row line (`bottomBorder`) takes its width out of the bottom padding, so the box is as high as the canvas's (its stroke takes no room).
            if (key === 'root' && prop === 'paddingY' && props.bottomBorder !== undefined) decls.push(`  padding-block-end: max(0px, calc(var(${cssVarOf(template.id, source)}) - var(${cssVarOf(template.id, props.bottomBorder)})));\n`);
        }
        if (kind === 'line') decls.push(...lineDecls(template, key, props, tokens));
        if (!decls.length) return '';
        const selector = key === 'root' ? `.${template.id}` : `.${template.id}-${key}`;
        // A gap a token maps may be negative, which CSS drops (the gap is 0 then); each flow child after the first takes min(0px, gap) as its margin.
        const gapRef = props.gap !== undefined && tokens.includes(props.gap) ? `var(${cssVarOf(template.id, props.gap)})` : null;
        let overlap = '';
        if (gapRef !== null) {
            const vertical = (key === 'root' ? template.rootLayout : template.anatomy.find(s => s.id === key)?.layout) === 'vertical';
            overlap = `${selector} > * + * {\n  ${vertical ? 'margin-top' : 'margin-left'}: min(0px, ${gapRef});\n}\n`;
        }
        const rule = `${selector} {\n${decls.join('')}}\n${overlap}`;
        if (controlOf(template)?.slot === key && props.placeholder) return `${rule}${selector}::placeholder {\n  color: var(${cssVarOf(template.id, props.placeholder)});\n}\n`;
        // A glyph draws its outline as an inline svg: without a display of its own it sits on the text
        // baseline, so the strut pushes it below the span centre on every font. As a block it fills the
        // centred span exactly, and the ink (centred in its own space) lands centred.
        if (kind === 'glyph') return `${rule}${selector} svg {\n  display: block;\n}\n`;
        return rule;
    }).filter(Boolean);
}

/**
 * The stylesheet: one block per combination of variable modes with its base tokens, then one block per state holding only
 * the tokens that state changes. Problems are pushed onto `problems` with the modes they belong to.
 * @param {import('../templates/schema.js').TemplateSchema} template
 * @param {{ variables: Record<string, string | null> }} binding
 * @param {{ collections?: any[], items?: any[] }} variables
 * @param {any[]} problems
 */
/**
 * The declarations of a line slot: an empty block whose one border is the rule, along the slot's axis. The colour and the width are its tokens; the style is solid here
 * and the Style mode's rule (see the variant styles below) makes it dashed or dotted. A rule that fills takes what is left of the row; a fixed one keeps its token's length.
 * @param {any} template
 * @param {string} key the slot id
 * @param {Record<string, string>} props the slot's display mapping
 * @param {string[]} tokens
 * @returns {string[]}
 */
function lineDecls(template, key, props, tokens) {
    const slot = template.anatomy.find(s => s.id === key);
    const v = prop => (props[prop] !== undefined && tokens.includes(props[prop]) ? `var(${cssVarOf(template.id, props[prop])})` : undefined);
    const side = slot.axis === 'horizontal' ? 'top' : 'left';
    const decls = ['  display: block;\n', '  box-sizing: content-box;\n', '  flex-shrink: 0;\n', `  border-${side}: ${v('strokeWidth')} solid ${v('stroke')};\n`];
    if (slot.axis === 'horizontal') decls.push('  height: 0;\n', slot.fill === true ? '  flex: 1 1 0;\n' : `  width: ${v('width')};\n`);
    else decls.push('  width: 0;\n', slot.fill === true ? '  align-self: stretch;\n' : `  height: ${v('height')};\n`);
    return decls;
}

/**
 * The CSS line style of a master's stroke: its own Solid, Dash or Dots. A Variant that sets a style (dashed) overrides it by its
 * attribute rule, so the master's style is the default of every Variant that sets none.
 * @param {any} master
 * @returns {'solid' | 'dashed'}
 */
function lineStyleOf(master) {
    return master.strokeStyle === 'dash' ? 'dashed' : 'solid';
}


/**
 * The hover rule of each icon slot that declares a hover colour token (the Input's clear icon): the slot takes that colour while the pointer
 * is over it and the component is not disabled. Hover has no static canvas visual, so the canvas keeps the rest colour.
 * @param {import('../templates/schema.js').TemplateSchema} template
 * @returns {string[]}
 */
function iconHoverRules(template) {
    const guard = template.focusTarget === 'wrapper' ? ':not(:has(:disabled))' : notDisabledOf(template);
    return iconDefsOf(template).filter(def => def.tokens?.hoverColour !== undefined && def.slot !== undefined)
        .map(def => `.${template.id}${guard} .${template.id}-${def.slot}:hover {\n  color: var(${cssVarOf(template.id, def.tokens.hoverColour)});\n}\n`);
}

/**
 * A swap icon's visibility follows its local state: the side shown while the state holds hides until it does, the side shown
 * while it is off hides while it does. Play and the export share them; the export's JSX gates the same way.
 * @param {import('../templates/schema.js').TemplateSchema} template
 * @returns {string[]}
 */
function swapRules(template) {
    return iconDefsOf(template).filter(def => def.swap && def.slot !== undefined).flatMap(def => {
        const by = def.swap.by;
        const attr = toggleStatesOf(template).includes(by) ? localAttrOf(by) : stateAttributesOf(template).find(a => a.prop === (typeof by === 'string' ? by : by.prop))?.attr;
        if (!attr) return [];
        // Only the hidden side is written; the shown side keeps the display its element has. !important, because Play draws a nested icon with an inline display.
        const hidden = def.swap.is === true ? `.${template.id}:not([${attr}]) .${template.id}-${def.slot}` : `.${template.id}[${attr}] .${template.id}-${def.slot}`;
        return [`${hidden} {\n  display: none !important;\n}\n`];
    });
}

/**
 * The blocked rule of a template whose click a prop blocks (see element.blockClickProps): while blocked for a reason
 * other than its disabled state, the root draws at the loading opacity and takes no pointer, so hover, pressed and
 * focus cannot land on it either. Play and the export share it.
 * @param {import('../templates/schema.js').TemplateSchema} template
 * @returns {string[]}
 */
function blockedRules(template) {
    if (!(template.element.blockClickProps?.length ?? 0)) return [];
    const enabled = DISABLEABLE.has(template.element.tag) ? ':not(:disabled)' : ':not([aria-disabled="true"])';
    // The canvas dims the root layer (fill and border) and each child layer on its own. A group opacity would dim the children over the
    // page instead, so the root mixes its own colours with white and each child takes the opacity. Assumes a white page (the Play stage).
    // shortcut: mixes with #ffffff, not the page colour; upgrade when a Play stage has another background.
    // The border mixes with transparent: a transparent border (a solid Button) must stay clear over the mixed fill, and an opaque one over a white fill lands on the canvas colour.
    // shortcut: an opaque border over a non-white fill comes out slightly light; upgrade if a variant needs it.
    const mix = `${Math.round(LOADING_OPACITY * 100)}%`;
    return [`.${template.id}[data-blocked]${enabled} {\n  background-color: color-mix(in srgb, var(${cssVarOf(template.id, 'bg')}) ${mix}, #ffffff);\n  border-color: color-mix(in srgb, var(${cssVarOf(template.id, 'border')}) ${mix}, transparent);\n  pointer-events: none;\n}\n`, `.${template.id}[data-blocked]${enabled} > * {\n  opacity: ${LOADING_OPACITY};\n}\n`];
}

/**
 * The click-wave rules for a wave template: the ::after ring inherits the host radius, starts at zero spread and is
 * transparent, and expands to the antd spread while fading when data-wave-on is set. The host colour comes from the
 * wave-color token, so it follows the button colour per mode.
 * @param {import('../templates/schema.js').TemplateSchema} template
 */
function waveRules(template) {
    // The keyframes are one text for every wave template (a page holds several stylesheets, and a second @keyframes of the same name replaces the first), so they
    // read the colour from a custom property the ring sets on its own element, from its template's token.
    const color = `var(${WAVE_COLOR_VAR})`;
    return [
        `.${template.id}[data-wave-on]::after {\n  animation: ${WAVE_ANIMATION};\n}\n`,
        `.${template.id}::after {\n  content: '';\n  position: absolute;\n  inset: 0;\n  border-radius: inherit;\n  pointer-events: none;\n  ${WAVE_COLOR_VAR}: var(${cssVarOf(template.id, 'wave-color')});\n  box-shadow: 0 0 0 0 ${color};\n  opacity: 0;\n}\n`,
        `@keyframes ${WAVE_KEYFRAMES} {\n  0% { box-shadow: 0 0 0 0 ${color}; opacity: ${WAVE_START_OPACITY}; }\n  20% { box-shadow: 0 0 0 ${WAVE_SPREAD} ${color}; }\n  100% { box-shadow: 0 0 0 ${WAVE_SPREAD} ${color}; opacity: 0; }\n}\n`,
    ].join('\n');
}

/**
 * Reduced motion kills the focus transition, the wave and template motion. Emitted per template with interaction or motion behaviour.
 * @param {import('../templates/schema.js').TemplateSchema} template
 */
/**
 * The motion rules of a template, from its schema `motion` (antd timings and easings only): colour
 * transitions, glyph draw-in appearances, the sliding handle and the press grow. Play and the export
 * share them; the canvas never reads them. A disabled root neither transitions nor plays an appearance.
 * @param {import('../templates/schema.js').TemplateSchema} template
 * @returns {string[]}
 */
/**
 * The cursor a root takes: `cursor: [{ when, value }]` while a boolean prop holds (Card's Hoverable: a pointer), `[{ unless, value }]` while it does not
 * (a Breadcrumb's inactive item), each with the prop an attribute state of the root; with neither, while the root is hovered.
 * @param {any} template
 */
function listResetRules(template) {
    const reset = selector => `${selector} {\n  list-style: none;\n  margin: 0;\n  padding: 0;\n}\n`;
    // A root that is a list (Timeline, Stepper, Tree) keeps the browser's list indent (40px) unless reset: the canvas has none.
    const root = ['ol', 'ul'].includes(template.element?.tag) ? [reset(`.${template.id}`)] : [];
    // A list item is a flex box, so the browser's line strut (the inherited line height) does not make it taller than the layer inside it, as the canvas has it.
    return [...root, ...(template.slots ?? []).filter(s => s.between && s.box !== undefined).flatMap(s => [reset(`.${template.id}-${s.box}`), `.${template.id}-${s.box} > li {\n  display: flex;\n}\n`])];
}

function cursorRules(template) {
    const attrOf = prop => stateAttributesOf(template).find(a => a.prop === prop)?.attr;
    return (template.cursor ?? []).flatMap(({ when, unless, value }) => {
        if (unless !== undefined) {
            const attr = attrOf(unless);
            return attr ? [`.${template.id}:hover:not([${attr}]) {\n  cursor: ${value};\n}\n`] : [];
        }
        if (when === undefined) return [`.${template.id}:hover {\n  cursor: ${value};\n}\n`];
        const attr = attrOf(when);
        return attr ? [`.${template.id}[${attr}] {
  cursor: ${value};
}
`] : [];
    });
}

function motionRules(template) {
    const motion = template.motion;
    if (!motion) return [];
    const out = [];
    const dis = disabledPseudoOf(template);
    const notDis = notDisabledOf(template);
    // The exit of a dismissed root: the fade and scale of the motion, over the transition the exit names (Play only; the export has no such attribute).
    if (motion.exit) {
        const { duration, timing, to } = motion.exit;
        out.push(`.${template.id} {\n  transition: ${Object.keys(to).map(p => `${p} ${duration} ${timing}`).join(', ')};\n}\n`, `.${template.id}[data-dismissed] {\n${Object.entries(to).map(([p, v]) => `  ${p}: ${v};`).join('\n')}\n}\n`);
    }
    // The entrance of the root: a keyframe from the `from` declarations to the root's own look, played when the root is drawn (an overlay opening, a mount).
    if (motion.enter) {
        const { duration, timing, from } = motion.enter;
        const name = `midas-${template.id}-enter`;
        out.push(`@keyframes ${name} {\n  from {\n${Object.entries(from).map(([p, v]) => `    ${p}: ${v};`).join('\n')}\n  }\n}\n`, `.${template.id} {\n  animation: ${name} ${duration} ${timing};\n}\n`);
    }
    const selOf = key => key === 'root' ? `.${template.id}` : `.${template.id}-${key}`;
    for (const t of motion.transitions ?? []) {
        const sel = selOf(t.key);
        out.push(`${sel} {\n  transition: ${t.props.map(p => `${p} ${t.duration} ${t.timing}${t.delay ? ` ${t.delay}` : ''}`).join(', ')};\n}\n`);
        // A control taking the disabled state swaps colours with no transition, so the swap is instant.
        if (dis) out.push(`${t.key === 'root' ? `.${template.id}${dis}` : `.${template.id}${dis} ${sel}`} {\n  transition: none;\n}\n`);
    }
    for (const a of motion.appearances ?? []) {
        const name = `midas-${template.id}-${a.key}-in`;
        out.push(`@keyframes ${name} {\n  from {\n${Object.entries(a.from).map(([p, v]) => `    ${p}: ${v};`).join('\n')}\n  }\n}\n`);
        const roots = a.states.map(s => `.${template.id}[${stateAttributesOf(template).find(x => x.state === s)?.attr}]${notDis} .${template.id}-${a.key}`);
        out.push(`${roots.join(', ')} {\n  animation: ${name} ${a.duration} ${a.timing}${a.delay ? ` ${a.delay}` : ''} backwards;\n}\n`);
    }
    if (motion.press) {
        const { key, token, prop, growRatio } = motion.press;
        out.push(`.${template.id}:active${notDis} .${template.id}-${key} {\n  ${prop}: calc(var(${cssVarOf(template.id, token)}) * ${1 + growRatio});\n}\n`);
    }
    return out;
}
/**
 * What a press on a container does to the look, for Play and the export (the canvas is static): the pointer cursor, the hover and pressed colour of the glyph inside it (tokens),
 * and, while its limit is reached (`blockedBy`, a state of the root), a muted half that takes no click. A disabled control changes nothing.
 * @param {any} template
 * @returns {string[]}
 */
function pressRules(template) {
    const id = template.id, out = [];
    const dead = ':not(:has(:disabled))';
    for (const entry of (template.press ?? []).filter(p => template.anatomy.find(s => s.id === p.slot)?.kind === 'frame')) {
        const box = `.${id}-${entry.slot}`;
        const free = entry.blockedBy ? `:not([${stateAttributesOf(template).find(a => a.prop === entry.blockedBy).attr}])` : '';
        out.push(`${box} {\n  cursor: pointer;\n}\n`, `.${id}:has(:disabled) ${box} {\n  cursor: not-allowed;\n}\n`);
        // A frame with no glyph is hovered as a box: its background takes the fill (the Pagination cells and arrows).
        const inner = entry.glyph === undefined ? '' : ` .${id}-${entry.glyph}`;
        const prop = entry.glyph === undefined ? 'background-color' : 'color';
        if (entry.hoverFill) out.push(`.${id}${free}${dead} ${box}:hover${inner} {\n  ${prop}: var(${cssVarOf(id, entry.hoverFill)});\n}\n`);
        if (entry.activeFill) out.push(`.${id}${free}${dead} ${box}:active${inner} {\n  ${prop}: var(${cssVarOf(id, entry.activeFill)});\n}\n`);
        if (entry.blockedBy) out.push(`.${id}[${stateAttributesOf(template).find(a => a.prop === entry.blockedBy).attr}] ${box} {\n  cursor: not-allowed;\n  pointer-events: none;\n}\n`);
    }
    return out;
}

/**
 * What an expand press lifts: while the root says it is expanded (`data-expanded`, Play flips it, the export keeps it in local state), the line clamp of the text a prop clamps is gone.
 * !important, because Play draws the clamp as the text layer's inline style.
 * @param {any} template
 * @returns {string[]}
 */
/** A truncated row's ellipsis and its dropdown: the menu of hidden items is shown while the root says the dropdown is open (press.js OVERFLOW_ATTR). */
function overflowRules(template) {
    return (template.slots ?? []).filter(s => s.overflow).flatMap(s => [
        `.${template.id}-${s.overflow.layer} { position: relative; cursor: pointer; }`,
        `.${template.id}-menu { display: none; position: absolute; top: 100%; left: 0; z-index: var(--z-dropdown); background: Canvas; color: CanvasText; white-space: nowrap; }`,
        `.${template.id}[data-overflow-open] .${template.id}-menu { display: block; }`,
        `.${template.id}-menu-item { display: block; padding: 4px 8px; }`,
    ]);
}
/** The class of a popup's box: the box slot's anatomy frame (`optionsBox`), the element the export draws, not the slot id. */
const popupBoxSelector = (template, popup) => `.${template.id}-${popupBoxOf(template, popup)}`;

/** A popup box (a Select's option list): hidden while the root does not carry its state attribute, placed under the root (or above it, see popup.js). */
function popupRules(template) {
    return (template.popups ?? []).flatMap(popup => {
        const attr = localAttrOf(popup.state);
        const box = popupBoxSelector(template, popup);
        const rules = [
            `.${template.id} { position: relative; }`,
        ];
        // The entrance and the exit (Play and the export; the canvas is static): the box eases between shown and hidden over the Motion tokens, and `display` is a discrete
        // transition, so the box stays drawn until its fade ends and is display none after (a flow box then gives its room back). A placed box zooms from the trigger's side with
        // the individual `scale` property (its `transform` and `translate` place it); a list or a flow box drops in a few px. Reduced motion has no transition at all.
        const away = popup.placement !== undefined ? 'scale: 0.9;' : 'transform: translateY(-4px);';
        const ease = 'var(--motion-duration-base) var(--motion-easing-out)';
        rules.push(
            `${box} { transition: opacity ${ease}, transform ${ease}, scale ${ease}, display ${ease} allow-discrete; }`,
            `.${template.id}:not([${attr}]) ${box} { display: none; opacity: 0; ${away} pointer-events: none; }`,
            `@starting-style { .${template.id}[${attr}] ${box} { opacity: 0; ${away} } }`);
        // Icons that turn over while the popup is shown (an accordion's chevron), over the Motion tokens; reduced motion keeps the turn, not the glide.
        if (popup.turn?.length) {
            const turned = popup.turn.map(id => `.${template.id}[${attr}] .${template.id}-${id}`).join(', ');
            const all = popup.turn.map(id => `.${template.id}-${id}`).join(', ');
            rules.push(`${all} { transition: transform var(--motion-duration-slow) var(--motion-easing-in-out); }`, `${turned} { transform: rotate(180deg); }`, `@media (prefers-reduced-motion: reduce) { ${all} { transition: none; } }`);
        }
        // A flow popup (an Accordion's content) stays in the layout: shown or hidden by the root's attribute, never placed.
        if (popup.flow) return rules;
        // A popup placed by a prop: one rule per option on the root's data attribute (the corners line the box's edge up with the trigger's), `auto` is measured by popup.js.
        if (popup.placement !== undefined) {
            const sel = option => `.${template.id}[data-popup-placement="${option}"] ${box}`;
            const at = { top: 'bottom: 100%; left: 50%; transform: translateX(-50%);', bottom: 'top: 100%; left: 50%; transform: translateX(-50%);', left: 'right: 100%; top: 50%; transform: translateY(-50%);', right: 'left: 100%; top: 50%; transform: translateY(-50%);', 'top-left': 'bottom: 100%; left: 0;', 'top-right': 'bottom: 100%; right: 0;', 'bottom-left': 'top: 100%; left: 0;', 'bottom-right': 'top: 100%; right: 0;', auto: 'top: 100%; left: 0;' };
            // The gap to the trigger is the root's own gap token (the canvas draws it between the trigger and the box); the arrow is a rotated square of the bubble's fill.
            const gapName = template.display?.root?.gap;
            const off = gapName ? `var(--${template.id}-${kebabCase(gapName)})` : '0px';
            const sideOf = o => (o.startsWith('top') ? 'top' : o.startsWith('left') ? 'left' : o.startsWith('right') ? 'right' : 'bottom');
            const margin = { top: 'margin-bottom', bottom: 'margin-top', left: 'margin-right', right: 'margin-left' };
            const out = [...rules, `${box} { position: absolute; z-index: var(--z-${popup.layer ?? 'dropdown'}); width: max-content; }`, ...popupPlacementOf(template).options.map(o => `${sel(o)} { ${at[o]} ${margin[sideOf(o)]}: ${off}; }`), `${sel('auto')}[data-popup-side="above"] { top: auto; bottom: 100%; margin-top: 0; margin-bottom: ${off}; }`];
            if (popup.arrow !== undefined) {
                const s = `var(--${template.id}-${kebabCase(popup.arrow)})`;
                const arrowAt = { top: `top: 100%; margin-top: calc(${s} / -2); `, bottom: `bottom: 100%; margin-bottom: calc(${s} / -2); `, left: `left: 100%; margin-left: calc(${s} / -2); `, right: `right: 100%; margin-right: calc(${s} / -2); ` };
                const along = o => (/-left$/.test(o) ? `left: calc(${s} * 1.5); ` : /-right$/.test(o) ? `right: calc(${s} * 1.5); ` : o === 'left' || o === 'right' ? `top: 50%; margin-top: calc(${s} / -2); ` : `left: 50%; margin-left: calc(${s} / -2); `);
                out.push(`${box}::after { content: ""; position: absolute; width: ${s}; height: ${s}; background: inherit; transform: rotate(45deg); }`);
                for (const o of popupPlacementOf(template).options) out.push(`${sel(o)}::after { ${arrowAt[sideOf(o)]}${o === 'auto' ? 'left: calc(' + s + ' * 1.5); ' : along(o)}}`);
                out.push(`${sel('auto')}[data-popup-side="above"]::after { bottom: auto; top: 100%; margin-bottom: 0; margin-top: calc(${s} / -2); }`);
            }
            return out;
        }
        return [...rules, `${box} { position: absolute; z-index: var(--z-dropdown); left: 0; ${popup.matchTrigger ? 'right: 0;' : 'min-width: 100%; width: max-content;'} }`];
    });
}
/**
 * The sort indicator (a sort press): dimmed while its column is unsorted, full while the cell says it is sorted, and turned for a descending column. The
 * cell's `data-sort` is written by Play only (press.js applySort), so the export keeps the glyph at rest.
 * @param {any} template
 * @returns {string[]}
 */
function sortRules(template) {
    const entry = (template.press ?? []).find(p => p.sort);
    if (!entry) return [];
    const id = template.id, { asc, desc } = entry.sort;
    return [
        `.${id}-${asc}, .${id}-${desc} {\n  opacity: 0.35;\n}\n`,
        `.${id}[data-sort="asc"] .${id}-${asc}, .${id}[data-sort="desc"] .${id}-${desc} {\n  opacity: 1;\n}\n`,
    ];
}
function expandRules(template) {
    if (!(template.press ?? []).some(p => p.expand)) return [];
    const writer = fieldWritersOf(template).find(w => w.field === 'maxLines');
    return [`.${template.id}[${localAttrOf('expanded')}] .${template.id}-${writer.key} {
  display: block !important;
  -webkit-line-clamp: unset !important;
  overflow: visible !important;
}
`];
}

/**
 * The hover colour of a glyph (`hoverFill`, a colour token): Play and the export only, the canvas is static. A disabled control never changes it.
 * @param {any} template
 * @returns {string[]}
 */
function glyphHoverRules(template) {
    const off = template.focusTarget === 'wrapper' ? ':not(:has(:disabled))' : notDisabledOf(template);
    return template.anatomy.filter(slot => slot.kind === 'glyph' && slot.hoverFill !== undefined)
        .map(slot => `.${template.id}${off} .${template.id}-${slot.id}:hover {
  color: var(${cssVarOf(template.id, slot.hoverFill)});
}
`);
}

/**
 * The handler column that appears on hover or focus (`reveal`): drawn on the canvas always, here transparent and one `slide` off to the right until the control is hovered or holds
 * focus, then fading and sliding in over the time and easing antd gives it (motionDurationMid), and back out on leave. A disabled control never reveals it, and reduced motion shows it
 * at once with no slide.
 * @param {any} template
 * @returns {string[]}
 */
function revealRules(template) {
    if (!template.reveal) return [];
    const id = template.id, slot = `.${id}-${template.reveal.slot}`, off = ':not(:has(:disabled))';
    const { duration, easing, slide } = template.reveal;
    return [
        // The slide leaves the box, so the control clips it: the column never shows outside the border while it moves.
        `.${id} {\n  overflow: hidden;\n}\n`,
        `${slot} {\n  opacity: 0;\n  transform: translateX(${slide});\n  pointer-events: none;\n  transition: opacity ${duration} ${easing}, transform ${duration} ${easing};\n}\n`,
        `.${id}:hover${off} ${slot},\n.${id}:focus-within${off} ${slot} {\n  opacity: 1;\n  transform: translateX(0);\n  pointer-events: auto;\n}\n`,
        `@media (prefers-reduced-motion: reduce) {\n  ${slot} {\n    transition: none;\n    transform: none;\n  }\n}\n`,
    ];
}

function reducedMotion(template) {
    // A dismissed root under reduced motion has no exit: it is hidden at once.
    const dismissed = template.motion?.exit ? `\n  .${template.id}[data-dismissed] {\n    display: none;\n  }` : '';
    // Every export and Play stylesheet carries the same global rule (docs/prioritas-p0-p3.md 3.2); the pseudo-elements are the wave's and the ring's.
    return `@media (prefers-reduced-motion: reduce) {\n  *, *::before, *::after {\n    transition: none !important;\n    animation: none !important;\n  }${dismissed}\n}\n`;
}

/**
 * The rules of a multiline control, scoped to the kind that has it (the root says it as a data attribute). The whole box acts as the field: the cursor is the text cursor over
 * it (not-allowed while disabled). The field fills the box in both directions, at least `rows` lines tall (rows x line height, tokens) and, with autoSize, between the min and max
 * rows; the box adds its padding around it. Resize is one rule per option on the data attribute; autoSize never resizes. The native grip is hidden: the grip glyph is the handle.
 * @param {any} template
 * @returns {string[]}
 */
function multilineRules(template) {
    const ml = controlOf(template)?.multiline;
    if (!ml) return [];
    const id = template.id, slot = controlOf(template).slot;
    const kind = ml.when ? `[${enumAttrOf(template, ml.when.prop)}="${ml.when.is}"]` : '';
    const lineHeight = `var(${cssVarOf(id, template.display[slot].typography)}-line-height)`;
    const rows = name => `var(--${id}-${kebabCase(name)})`;
    const height = count => `calc(${count} * ${lineHeight})`;
    const auto = `[data-${kebabCase(ml.autoSize)}]`, root = `.${id}${kind}`, field = `${root} .${id}-${slot}`;
    return [
        `${root} {\n  cursor: text;\n}\n`,
        `${root}:has(:disabled) {\n  cursor: not-allowed;\n}\n`,
        `${field} {\n  display: block;\n  flex: 1 1 auto;\n  align-self: stretch;\n  min-width: 0px;\n  min-height: ${height(rows(ml.rows))};\n  resize: none;\n}\n`,
        `${field}::-webkit-resizer {\n  display: none;\n}\n`,
        `${root}${auto} .${id}-${slot} {\n  min-height: calc(var(--${id}-${kebabCase(ml.minRows)}, ${rows(ml.rows)}) * ${lineHeight});\n  max-height: ${height(rows(ml.maxRows))};\n}\n`,
        `${root}[data-${kebabCase(ml.resize)}="vertical"] .${id}-${slot} {\n  resize: vertical;\n}\n`,
    ];
}

/**
 * The rules that read what the layout, gap and width props put on the root (see fieldStyleOf): a layout is one rule per option on the data attribute, a gap
 * and a width read their custom property (a width falls back to auto, the hugging layer).
 * @param {any} template
 * @returns {string[]}
 */
/**
 * The width of each ratio layer (ratio.js): its share (a custom property the component writes) of the rail's width less the room the thumbs take, one thumb, or two while
 * the doubling boolean holds. More specific than the layer's own class, so it wins over the width the master drew.
 */
function ratioRules(template) {
    const r = template.ratio;
    if (!r) return [];
    // No thumb: the whole rail is the room.
    const thumbVar = r.thumb === undefined ? '0px' : `var(--${template.id}-${kebabCase(template.display[r.thumb].size)})`;
    const sel = layer => `.${template.id} .${template.id}-${layer}`;
    return r.layers.flatMap(l => [
        `${sel(l.layer)} { width: calc((100% - ${thumbVar}) * var(--${template.id}-ratio-${l.layer})); }`,
        ...(r.double ? [`.${template.id}[data-${kebabCase(r.double)}] .${template.id}-${l.layer} { width: calc((100% - ${thumbVar} * 2) * var(--${template.id}-ratio-${l.layer})); }`] : []),
    ]);
}
/** The columns of a time panel scroll: they are clipped to a few options, and the rest is a scroll away. */
function timePanelRules(template) {
    return (template.timePanel?.columns ?? []).map(c => `.${template.id}-${c} { overflow-y: auto; }`);
}
function fieldRules(template, master, childrenOf) {
    // The decoration lines of one layer compose: one rule per line on its own, then one for every pair (more specific, so it wins) with the value the node holds.
    const flagWriters = fieldWritersOf(template).filter(w => w.flag !== undefined);
    return fieldWritersOf(template).flatMap(({ prop, key, field, values, flag }) => {
        const target = key === 'root' ? '' : ` .${template.id}-${key}`;
        if (field === 'fontStyle') return [`.${template.id}[data-${kebabCase(prop)}]${target} {\n  font-style: italic;\n}\n`];
        if (flag !== undefined) {
            const same = flagWriters.filter(w => w.key === key && w.field === field);
            const rules = [`.${template.id}[data-${kebabCase(prop)}]${target} {\n  text-decoration: ${flag};\n}\n`];
            if (same[same.length - 1].prop === prop) {
                const all = same.map(w => `[data-${kebabCase(w.prop)}]`).join('');
                if (same.length > 1) rules.push(`.${template.id}${all}${target} {\n  text-decoration: ${textDecorationOf(same.map(w => w.flag))};\n}\n`);
            }
            return rules;
        }
        // A clamp: while the root says it is on, the text shows its rows (the row count prop of the same layer) and cuts the rest.
        if (field === 'textTruncate') {
            const rows = fieldWritersOf(template).find(w => w.field === 'maxLines' && w.key === key);
            return [`.${template.id}[data-${kebabCase(prop)}]${target} {\n  display: -webkit-box;\n  -webkit-box-orient: vertical;\n  -webkit-line-clamp: ${rows ? `var(--${template.id}-${kebabCase(rows.prop)})` : '1'};\n  overflow: hidden;\n}\n`];
        }
        if (field === 'maxLines') return [];
        if (field === 'layout') {
            // A slot that fills the width it is given takes the cross axis of a vertical root and what is left of the row in a horizontal one (flowSizing, per option).
            const fills = key === 'root' ? (template.slots ?? []).filter(slot => slot.fill).map(slot => slot.id) : [];
            const direction = option => `.${template.id}[data-${prop}="${option}"]${target} {\n  flex-direction: ${(values?.[option] ?? option) === 'horizontal' ? 'row' : 'column'};\n}\n`;
            const fill = (option, id) => `.${template.id}[data-${prop}="${option}"] .${template.id}-${id} {\n${option === 'horizontal' ? '  flex: 1 1 0;\n  min-width: 0px;\n  align-self: auto;' : '  flex: none;\n  align-self: stretch;'}\n}\n`;
            return template.props[prop].options.flatMap(option => [direction(option), ...fills.map(id => fill(option, id))]);
        }
        // A prop that aligns the content to the end: one rule per side, selected on the data attribute the root carries.
        if (field === 'counterAlign') return alignValuesOf({ values, field }).map(side => `.${template.id}[data-${prop}-cross="${side}"]${target} {\n  align-items: ${side === 'center' ? 'center' : `flex-${side}`};\n}\n`);
        if (field === 'primaryAlign') return alignValuesOf({ values, field }).map(side => `.${template.id}[data-${prop}-align="${side}"]${target} {\n  justify-content: ${justifyOf(side)};\n}\n`);
        // A picture is drawn on the layer's own box, which clips it, over the box's own flat colour (the fallback until the picture loads, or if it fails). Its fit comes from the
        // fill the main component's layer holds (the same props the canvas reads).
        if (field === 'imageFill') {
            const layer = key === 'root' ? master : childrenOf(master.id).find(c => c.behavior?.group === key || c.behavior?.slot === key);
            const masterFill = layer?.fills?.find(f => f.type === 'image' || f.type === 'video' || isGradientFill(f) || f.type === 'pattern') ?? { mode: 'fill' };
            const layout = imageFillLayout(masterFill) ?? { position: 'center', size: 'cover', repeat: 'no-repeat' };
            const filter = imageAdjustFilter(masterFill);
            const rotation = imageRotationOf(masterFill);
            // A gradient on a picture layer is baked as its full CSS layer (the same string the canvas and Play read); a pattern
            // repeats the runtime picture as its tile (the baked tile size when the natural size is measured, the scale otherwise).
            const gradientBase = isGradientFill(masterFill) ? gradientCss(masterFill) : null;
            const patternBase = !gradientBase && masterFill.type === 'pattern' ? patternLayout(masterFill) : null;
            const tileSize = patternBase && masterFill.iw && masterFill.ih ? `${Math.round(masterFill.iw * (masterFill.scale || 1) * 100) / 100}px ${Math.round(masterFill.ih * (masterFill.scale || 1) * 100) / 100}px` : patternBase?.size;
            const lines = gradientBase ? [`background: ${gradientBase.layer};`] : patternBase
                ? [`background-image: var(--${template.id}-${prop});`, ...(tileSize ? [`background-size: ${tileSize};`] : []), `background-position: ${patternBase.position};`, `background-repeat: ${patternBase.repeat};`]
                : [`background-image: var(--${template.id}-${prop});`];
            if (!gradientBase && !patternBase) {
                if (layout.size) lines.push(`background-size: ${layout.size};`);
                if (layout.position) lines.push(`background-position: ${layout.position};`);
                lines.push(`background-repeat: ${layout.repeat};`);
            }
            if (filter) lines.push(`filter: ${filter};`);
            if (rotation) lines.push(`rotate: ${rotation}deg;`);
            // An instance's own fit overrides the main component's: one rule per fit, selected on the attribute the instance says.
            // Without an override the instance inherits the main component's values above.
            const fits = ['fill', 'fit', 'crop', 'tile'].map(mode => {
                const base = mode === 'crop' && masterFill.mode === 'crop' ? masterFill : { mode };
                const l = imageFillLayout(base) ?? { repeat: 'no-repeat' };
                return `.${template.id}[data-${prop}-fit="${mode}"]${target} {\n  background-size: ${l.size ?? 'auto'};\n  background-position: ${l.position ?? '0 0'};\n  background-repeat: ${l.repeat};\n}\n`;
            });
            const scaleRule = `.${template.id}[data-${prop}-scale]${target} {\n  background-size: var(--${template.id}-${prop}-size);\n}\n`;
            // An instance's own rotation and adjustment override the main component's: the same props the canvas reads, as custom properties the rules read.
            const rotateRule = `.${template.id}[data-${prop}-rotate]${target} {\n  rotate: var(--${template.id}-${prop}-rotate);\n}\n`;
            const filterRule = `.${template.id}[data-${prop}-filter]${target} {\n  filter: var(--${template.id}-${prop}-filter);\n}\n`;
            // An instance's own crop window overrides the main component's: the anchor as percentages and the zoom as a percentage of the box, the same
            // strings the export base draws (see cropCssVars), read from custom properties so one instance's crop never leaks into another's.
            const cropRule = `.${template.id}[data-${prop}-crop]${target} {\n  background-position: var(--${template.id}-${prop}-croppos);\n  background-size: var(--${template.id}-${prop}-cropsize);\n}\n`;
            // An instance's own video source is a video element on the layer's own box, clipped to it and its corners, below the children, with the
            // mode's object fit: the main component's mode is the base, and the fit prop overrides it per instance like it does the background.
            const videoClip = `.${template.id}[data-${prop}-video]${target} {\n  position: relative;\n  overflow: hidden;\n}\n`;
            const videoBase = `.${template.id}[data-${prop}-video]${target} video {\n  position: absolute;\n  inset: 0;\n  width: 100%;\n  height: 100%;\n  object-fit: ${videoObjectFit(masterFill.mode)};\n  object-position: ${videoObjectPosition(masterFill)};\n  border-radius: inherit;\n}\n`;
            const videoFits = [['fill', 'cover'], ['fit', 'contain'], ['tile', 'contain']].map(([mode, fit]) => `.${template.id}[data-${prop}-fit="${mode}"][data-${prop}-video]${target} video {\n  object-fit: ${fit};\n}\n`);
            const videoCrop = `.${template.id}[data-${prop}-fit="crop"][data-${prop}-video]${target} video {\n  object-fit: cover;\n  object-position: ${videoObjectPosition(masterFill.mode === 'crop' ? masterFill : { mode: 'crop' })};\n}\n`;
            return [`.${template.id}[data-${prop}]${target} {\n${lines.map(l => `  ${l}\n`).join('')}}\n`, ...fits, scaleRule, rotateRule, filterRule, cropRule, videoClip, videoBase, ...videoFits, videoCrop];
        }
        const own = key === 'root' ? `.${template.id}` : `.${template.id}-${key}`;
        return [`${own} {
  ${field === 'gap' ? `gap: var(--${template.id}-${prop})` : `width: var(--${template.id}-${prop}, auto)`};
}
`];
    });
}

/** The inset shadow that draws a stroke on one side of a box: the line the canvas paints inside the box, which takes no room in the layout. */
function sideShadowOf(side, width, colour) {
    const offset = { left: [width, '0'], right: [`calc(-1 * ${width})`, '0'], top: ['0', width], bottom: ['0', `calc(-1 * ${width})`] }[side];
    return `inset ${offset[0]} ${offset[1]} 0 ${colour}`;
}
/**
 * The rule of each container of the anatomy: the box frame's own auto layout and flow sizing, as the canvas lays it out (a missing frame is laid out as its
 * schema says). Its children are styled by their own rules.
 * @param {any} template
 * @param {any} master
 * @param {(id: string) => any[]} childrenOf
 * @returns {string[]}
 */
function groupRules(template, master, childrenOf) {
    // The layers of the master, at any depth (a container may sit in a container).
    const below = id => (childrenOf(id) ?? []).flatMap(c => [c, ...below(c.id)]);
    const held = below(master.id);
    // A container the master does not hold is laid out as the layer an instance gets (alignment, sizing, strokes, pinned edge), not as a bare frame.
    const layerOf = slot => held.find(c => c.behavior?.group === slot.id) ?? (slot.managed ? managedContainerLayer(template, slot.id, resolveProps(template, {}), { id: slot.id, parentId: master.id }) : { type: 'frame', layout: slot.layout, w: 0, h: 0, layoutSizingH: 'hug', layoutSizingV: 'hug' });
    return template.anatomy.filter(slot => slot.kind === 'frame').map(slot => {
        const node = layerOf(slot);
        const holder = slot.parent === undefined ? master : layerOf(template.anatomy.find(x => x.id === slot.parent));
        // An axis bound to a variable is the token's value (the display rule writes it): the node's own number is not a second source, and written after the token it would win.
        // The frames of one holder that fill its row share it equally when all of them fill (see fillShareCount): the browser's flex rounding is uneven from zero.
        // The siblings of one holder share it when they all show under the same condition (a Card's action cells show with the actions bar).
        const frames = template.anatomy.filter(s => s.kind === 'frame' && s.parent === slot.parent);
        const sameCondition = frames.every(s => JSON.stringify(s.shownWhen) === JSON.stringify(slot.shownWhen));
        const shares = slot.parent === undefined || !sameCondition ? 1 : fillShareCount(holder, frames.map(s => layerOf(s)));
        const sizing = flowSizing(node, holder, shares);
        if (node.vars?.w !== undefined) delete sizing.width;
        if (node.vars?.h !== undefined) delete sizing.height;
        // Padding and gap a display token maps are the token's: the layer's own fallback numbers would be written after it and win.
        // A frame that stacks its layers (layout none) is a grid of one cell: every layer takes the same cell, so they overlap.
        const layout = node.layout === 'none' ? { display: 'grid' } : flexOf(node, 0);
        const mapped = template.display[slot.id] ?? {};
        if (mapped.paddingX !== undefined || mapped.paddingY !== undefined) delete layout.padding;
        if (mapped.gap !== undefined) { delete layout.columnGap; delete layout.rowGap; }
        return `.${template.id}-${slot.id} {
${cssDecls({ ...layout, ...sizing }).join('')}}
${node.layout === 'none' ? `.${template.id}-${slot.id} > * {
  grid-area: 1 / 1;
}
` : ''}`;
    });
}

/**
 * The rule that hides each glyph while its state attribute is off: the glyph is always in the markup, and the root's attribute (`data-checked`) decides.
 * @param {any} template
 * @returns {string[]}
 */
function glyphRules(template) {
    const attrs = stateAttributesOf(template);
    const attrOf = prop => attrs.find(a => a.prop === prop).attr;
    return template.anatomy.filter(slot => slot.kind === 'glyph').flatMap(slot => {
        const on = `.${template.id}`, glyph = `.${template.id}-${slot.id}`;
        // A glyph is hidden when any of its tests fails: a state that must be on fails without its attribute, one that must be off fails with it, an enum option fails
        // while the root says another.
        const fails = glyphTests(slot.shownWhen).map(t => typeof t.is === 'string' ? `${on}:not([${enumAttrOf(template, t.prop)}="${t.is}"]) ${glyph}` : t.is ? `${on}:not([${attrOf(t.prop)}]) ${glyph}` : `${on}[${attrOf(t.prop)}] ${glyph}`);
        const press = (template.press ?? []).find(p => p.slot === slot.id);
        // A corner glyph is out of the flow, `inset` in from the box's outer corner: the border is inside the padding box, so the offset is the inset minus the border width (as the canvas, whose stroke is inside the box).
        const corner = slot.corner === 'bottom-right' ? [`${glyph} {\n  position: absolute;\n  right: calc(${slot.inset ? `var(${cssVarOf(template.id, slot.inset)})` : '0px'} - var(${cssVarOf(template.id, template.display.root.strokeWidth)}));\n  bottom: calc(${slot.inset ? `var(${cssVarOf(template.id, slot.inset)})` : '0px'} - var(${cssVarOf(template.id, template.display.root.strokeWidth)}));\n}\n`] : [];
        return [`${fails.join(',\n')} {
  display: none;
}
`, ...corner, ...(press ? [`${glyph} {
  cursor: ${press.resize ? 'ns-resize' : 'pointer'};
}
${on}:has(:disabled) ${glyph} {
  cursor: not-allowed;
}
`] : [])];
    });
}

/**
 * The rule of each content slot's element: the slot frame's own auto layout and flow sizing, the canvas rules (a missing frame is laid out as its schema
 * says, so the export still draws; Diagnostics report the missing frame). Nothing of the icon rules (size, colour) applies to slot content.
 * @param {any} template
 * @param {any} master
 * @param {(id: string) => any[]} childrenOf
 * @returns {string[]}
 */
function slotRules(template, master, childrenOf) {
    return (template.slots ?? []).filter(slot => !boxesOf(slot).length).map(slot => {
        // A slot the master holds no layer for (a conditional one, off at the sample props) is styled as the layer an instance makes of it (no gap, no padding, hugging).
        const node = childrenOf(master.id).find(c => c.propBind?.slot === slot.id) ?? { type: 'frame', layout: slot.layout, w: 0, h: 0, gap: 0, padding: 0, layoutSizingH: slot.fill === true ? 'fill' : 'hug', layoutSizingV: 'hug' };
        // An empty hug slot keeps the canvas's floor (emptySlotFloor): `:empty` is the canvas's childCount 0.
        const floorOf = dim => emptySlotFloor({ propBind: { slot: slot.id }, sourceId: slot.id }, dim, (dim === 'w' ? node.layoutSizingH : node.layoutSizingV) ?? 'hug', 0);
        // The canvas gives an empty slot its floor height only under a vertical holder (its main axis): a slot in a row takes none.
        const floorH = (slotHolderLayout(template, slot) === 'vertical') ? floorOf('h') : null;
        const floor = floorH === null ? '' : `.${template.id}-${slot.id}:empty {
  min-height: ${floorH}px;
}
`;
        return `.${template.id}-${slot.id} {
${cssDecls({ ...flexOf(node, 0), ...flowSizing(node, master) }).join('')}}
${floor}`;
    });
}

/**
 * The gradient and pattern fills of the main component per surface layer, plus an instance's own params for them: a master gradient is baked
 * as its full CSS layer (the same string the canvas and Play read, over the token colour fallback the display rules draw); a master pattern
 * keeps the token colour (its tile needs a runtime picture). An instance's own stops, positions, alpha, transform or tile, scale, spacing
 * and alignment ride custom properties read by rules that win over the base; an instance that says nothing keeps the main component's fill.
 * @param {any} template
 * @param {any} master
 * @param {(id: string) => any[]} childrenOf
 * @returns {string[]}
 */
function gradientPatternRules(template, master, childrenOf) {
    const layerOf = key => key === 'root' ? master : (childrenOf(master.id) ?? []).find(c => c.behavior?.group === key || c.behavior?.slot === key);
    return fillSurfaceKeys(template).flatMap(key => {
        const target = key === 'root' ? '' : ` .${template.id}-${key}`;
        const layer = layerOf(key);
        const fill = layer ? topFillOf(getFills(layer)) : undefined;
        const base = fill && isGradientFill(fill) ? gradientCss(fill) : null;
        return [
            ...(base ? [`.${template.id}${target} {\n  background: ${base.layer};\n}\n`] : []),
            `.${template.id}[data-${key}-gradient]${target} {\n  background: var(--${template.id}-${key}-gradient);\n}\n`,
            `.${template.id}[data-${key}-pattern]${target} {\n  background: var(--${template.id}-${key}-pattern);\n}\n`,
        ];
    });
}

/**
 * An instance's own whole-fill override per surface layer: the rule reads the instance's complete background first and wins by coming after the
 * base and picture rules; an instance that says nothing matches no rule and keeps the main component's fill.
 * @param {any} template
 * @returns {string[]}
 */
function fillOverrideRules(template) {
    return fillSurfaceKeys(template).map(key => {
        const target = key === 'root' ? '' : ` .${template.id}-${key}`;
        return `.${template.id}[data-${key}Fill]${target} {\n  background: var(--${template.id}-${key}Fill);\n}\n`;
    });
}
function stylesheet(template, binding, variables, problems, master, childrenOf, options = {}) {
    const dims = variableProps(template).map(([prop]) => prop);
    /** @type {Record<string, string[]>} */
    const modes = {};
    for (const dim of dims) {
        const collectionId = binding.variables[dim];
        if (!collectionId) { problems.push({ dimension: dim, reason: 'dimension-unbound' }); modes[dim] = []; continue; }
        const collection = (variables.collections || []).find(c => c.id === collectionId);
        if (!collection) { problems.push({ dimension: dim, reason: 'collection-missing' }); modes[dim] = []; continue; }
        if (!collection.modes?.length) problems.push({ dimension: dim, reason: 'no-modes' });
        modes[dim] = (collection.modes || []).map(/** @param {{ id: string }} m */ m => m.id);
    }
    const combos = dims.reduce((acc, dim) => acc.flatMap(combo => modes[dim].map(mode => ({ ...combo, [dim]: mode }))), [{}]);
    const geometry = { border: tokenValueOf(template, binding, variables, 'borderWidth'), outline: tokenValueOf(template, binding, variables, 'outlineWidth') };
    const blocks = displayRules(template, master, childrenOf, geometry);
    for (const [dim, def] of variableProps(template)) {
        // A style is keyed by the mode's name; the selector names the mode's id, as every other mode rule does.
        const collection = (variables.collections || []).find(c => c.id === binding.variables[dim]);
        for (const [key, rule] of Object.entries(def.styles ?? {})) {
            const mode = collection && modeOfStyleKey(collection.modes || [], key);
            if (!mode) continue;
            // The root draws the style as its border; a line slot draws it as its rule.
            const selectors = [`.${template.id}[data-${dim}="${mode.id}"]`, ...template.anatomy.filter(s => s.kind === 'line').map(s => `.${template.id}[data-${dim}="${mode.id}"] .${template.id}-${s.id}`)];
            blocks.push(`${selectors.join(',\n')} {\n  border-style: ${rule.borderStyle};\n}\n`);
        }
    }
    const { disabledState } = template.element;
    const defaults = resolveProps(template, {});
    // A studio preview (studioPreviews) is the canvas's view only: Play and the export never draw it.
    const stateNames = [...Object.keys(template.persistentStates).filter(name => !template.persistentStates[name].as || template.persistentStates[name].inert === true), ...Object.keys(template.previewStates).filter(s => !(template.studioPreviews ?? []).includes(s))];
    /** The tokens a state draws with, in the modes `modesNow`. */
    const changedOf = (state, modesNow) => {
        const persistent = template.persistentStates[state];
        return persistent
            ? previewOf(template, binding, modesNow, variables, { ...defaults, [persistent.prop]: true }, 'default').vars
            : previewOf(template, binding, modesNow, variables, template.previewRequires?.[state] ? { ...defaults, [template.previewRequires[state]]: true } : defaults, state).vars;
    };
    /** The rules of one state under `selector`: `delta` is what the state changes. */
    const emitState = (state, selector, delta) => {
            const pseudo = pseudoOf(template, state);
            const persistent = template.persistentStates[state];
            // The interaction switch reads the active variable, so status and mode colours fall out of the mode
            // blocks; only the rest colour is resolved. Schema-driven: any template declaring the token pair.
            const restVar = cssVarOf(template.id, 'outline-color');
            const activeTokens = [...(template.tokens.fromVariant ?? []), ...(template.tokens.fromColor ?? []), ...(template.tokens.fromStatus ?? []), ...(template.tokens.fromSize ?? [])];
            if (delta[restVar] !== undefined && activeTokens.includes('outline-color-active')) delta[restVar] = `var(${cssVarOf(template.id, 'outline-color-active')})`;
            // A disabled element shows only its disabled style: the other states never apply to it.
            // Nor do they apply while a click-blocking prop holds (a loading Button): those guards also exclude [data-blocked].
            // A wrapper focus target reflects the inner control state: the disabled rule matches
            // `:has(:disabled)`, focus matches `:has(:focus-visible)` with a `:focus-within` fallback, and the
            // other states are guarded by `:not(:has(:disabled))`. Plain `:focus`, `:focus-visible` and
            // `:disabled` never match the wrapper, so no dead rule is emitted for them.
            const wrapperTarget = template.focusTarget === 'wrapper';
            // A click-blocking prop held hides the interaction states, like disabled does; a persistent state it carries (a checked Switch that loads) still applies, as the canvas binds it.
            const blockedGuard = !persistent && (template.element.blockClickProps?.length ?? 0) ? ':not([data-blocked])' : '';
            const noDisabled = wrapperTarget ? [':not(:has(:disabled))', ...inertPseudosOf(template).map(p => `:not(:has(${p}))`)].join('') : notDisabledOf(template);
            // A marker state (strong, code) says how the text looks, not what it is doing: a disabled element keeps it, so it carries no disabled guard.
            const guard = state === disabledState || persistent?.marker === true || persistent?.inert === true ? '' : `${noDisabled}${blockedGuard}`;
            if (!Object.keys(delta).length) return;
            // A preview state does not apply while a state the root says as an attribute replaces the tokens it changes (the checked look wins over hover).
            const replaced = persistent ? '' : stateAttributesOf(template).filter(a => Object.keys(template.persistentStates[a.state].tokens).some(base => Object.hasOwn(template.previewStates[state] ?? {}, base))).map(a => `:not(${template.statePseudo[a.state]})`).join('');
            // A preview state gated by a boolean prop (Card's hover needs Hoverable) matches only while the root says the prop's attribute.
            const gateAttr = persistent ? undefined : stateAttributesOf(template).find(a => a.prop === template.previewRequires?.[state])?.attr;
            const gate = gateAttr ? `[${gateAttr}]` : '';
            const sels = !wrapperTarget ? [`${selector}${gate}${pseudo}${replaced}${guard}`]
                : state === disabledState ? [`${selector}:has(:disabled)`]
                : persistent && pseudo ? [`${selector}:has(${pseudo})${guard}`]
                : pseudo === ':focus' || pseudo === ':focus-visible' ? [`${selector}:has(:focus-visible)${guard}`, `${selector}:focus-within${guard}`]
                : [`${selector}${pseudo}${guard}`];
            for (const sel of sels) blocks.push(`${sel} {\n${declarations(delta)}}\n`);
    };
    for (const combo of combos) {
        const selector = `.${template.id}${dims.map(dim => `[data-${dim}="${combo[dim]}"]`).join('')}`;
        const base = previewOf(template, binding, combo, variables, defaults, 'default');
        for (const u of base.unresolved) problems.push({ ...u, ...combo });
        if (Object.keys(base.vars).length) blocks.push(`${selector} {\n${declarations(base.vars)}}\n`);
        for (const state of stateNames) emitState(state, selector, Object.fromEntries(Object.entries(changedOf(state, combo)).filter(([name, value]) => base.vars[name] !== value)));
    }
    // The theme: the first mode of the theme collection is what the rules above read; each other mode adds the values that differ from it, on the root that says its mode
    // (`data-theme`, written by Play from the node's resolved mode). A state's rule repeats what it changes in that mode, and what the mode changes under it.
    const themeCollection = options.themes ? (variables.collections || []).find(c => c.name === THEME_COLLECTION && (c.modes?.length ?? 0) > 1) : undefined;
    const differs = (a, b) => Object.fromEntries(Object.entries(a).filter(([name, value]) => b[name] !== value));
    for (const theme of (themeCollection?.modes ?? []).slice(1).map(m => m.id)) for (const combo of combos) {
        const selector = `.${template.id}${dims.map(dim => `[data-${dim}="${combo[dim]}"]`).join('')}[data-theme="${theme}"]`;
        const now = { ...combo, [themeCollection.id]: theme }, first = { ...combo, [themeCollection.id]: themeCollection.modes[0].id };
        const base = previewOf(template, binding, now, variables, defaults, 'default').vars;
        const baseDelta = differs(base, previewOf(template, binding, first, variables, defaults, 'default').vars);
        if (Object.keys(baseDelta).length) blocks.push(`${selector} {\n${declarations(baseDelta)}}\n`);
        for (const state of stateNames) {
            const drawn = changedOf(state, now);
            emitState(state, selector, { ...differs(drawn, base), ...differs(drawn, changedOf(state, first)) });
        }
    }
    // A hiding state takes the root out of Play and the export while it holds (the canvas keeps the node).
    for (const [state, def] of Object.entries(template.persistentStates)) if (def.hide === true) blocks.push(`.${template.id}${template.statePseudo[state]} {\n  display: none;\n}\n`);
    blocks.push(...iconHoverRules(template), ...blockedRules(template), ...swapRules(template));
    if (template.parts?.some(part => part.spin) || template.anatomy?.some(slot => slot.spin)) blocks.push(`@keyframes ${SPIN_KEYFRAMES} {\n  to { transform: rotate(360deg); }\n}\n`);
    if (template.parts?.some(part => part.scale)) blocks.push(`@keyframes ${SCALE_KEYFRAMES} {\n  0% { transform: scale(0); opacity: 0; }\n  50% { opacity: 1; }\n  100% { transform: scale(1); opacity: 0; }\n}\n`);
    if (template.parts?.some(part => part.pulse)) blocks.push(`@keyframes ${PULSE_KEYFRAMES} {\n  from { opacity: 0.3; transform: scale(0.75); }\n  to { opacity: 1; transform: scale(0.75); }\n}\n`);
    // A frame value may name `$travel`: the loop's travel token (a Size-keyed role), so a travel keeps its proportion at every Size.
    // A part or a container may loop (a container is the whole block: its glyph pulses with it).
    for (const part of [...(template.parts ?? []), ...(template.anatomy ?? [])]) if (part.loop) {
        const travel = part.loop.travel ? `var(${cssVarOf(template.id, part.loop.travel)})` : '';
        blocks.push(`@keyframes ${loopKeyframes(template.id, part.id)} {\n${part.loop.frames.map(f => `  ${f.at}% { ${Object.entries(f.props).map(([p, v]) => `${p}: ${String(v).replaceAll('$travel', travel)};`).join(' ')} }`).join('\n')}\n}\n`);
    }
    if (template.interaction?.wave) blocks.push(waveRules(template));
    blocks.push(...overflowRules(template), ...expandRules(template), ...sortRules(template), ...pressRules(template), ...popupRules(template), ...glyphHoverRules(template), ...ratioRules(template), ...timePanelRules(template), ...fieldRules(template, master, childrenOf), ...gradientPatternRules(template, master, childrenOf), ...fillOverrideRules(template), ...cursorRules(template), ...listResetRules(template), ...multilineRules(template), ...revealRules(template), ...motionRules(template), ...groupRules(template, master, childrenOf), ...glyphRules(template), ...slotRules(template, master, childrenOf));
    blocks.push(reducedMotion(template));
    const css = blocks.join('\n');
    return [css, ...(css.includes('var(--motion-') ? [motionRootCss(variables, problems)] : []), ...(css.includes('var(--z-') ? [zRootCss(variables, problems)] : [])].join('\n');
}

/**
 * The :root custom properties of the Motion collections, read from the document's variables (base mode, the first mode). A variable
 * the document lacks is a problem: Generate base makes it.
 * @param {{ collections?: any[], items?: any[] }} variables
 * @param {any[]} problems
 */
export function motionRootCss(variables, problems) {
    const collections = variables?.collections ?? [], items = variables?.items ?? [];
    const lines = [];
    for (const [collection, name] of MOTION_VARIABLES) {
        const coll = collections.find(c => c.name === collection);
        const item = coll ? items.find(i => i.collectionId === coll.id && i.name === name) : undefined;
        const value = item && coll.modes?.[0] ? item.values?.[coll.modes[0].id] : undefined;
        if (value === undefined) { problems.push({ reason: 'motion-missing', variable: `${collection}/${name}` }); continue; }
        lines.push(`  --motion-${name}: ${typeof value === 'number' ? `${value}ms` : value};`);
    }
    return `:root {\n${lines.join('\n')}\n}\n`;
}

/**
 * The :root custom properties of the Z-index collection, read from the document's variables (base mode). A variable the document lacks is a problem: Generate base makes it.
 * @param {{ collections?: any[], items?: any[] }} variables
 * @param {any[]} problems
 */
export function zRootCss(variables, problems) {
    const collections = variables?.collections ?? [], items = variables?.items ?? [];
    const coll = collections.find(c => c.name === 'Z-index');
    const lines = [];
    for (const name of Z_VARIABLES) {
        const item = coll ? items.find(i => i.collectionId === coll.id && i.name === name) : undefined;
        const value = item && coll.modes?.[0] ? item.values?.[coll.modes[0].id] : undefined;
        if (value === undefined) { problems.push({ reason: 'z-index-missing', variable: `Z-index/${name}` }); continue; }
        lines.push(`  --${name}: ${value};`);
    }
    return `:root {\n${lines.join('\n')}\n}\n`;
}

/**
 * @param {Record<string, string>} vars
 */
function declarations(vars) {
    return Object.entries(vars).map(([name, value]) => `  ${name}: ${value};\n`).join('');
}

/**
 * The name a template's component is written under: its name as an identifier, each word capitalised and the separators dropped ("Icon Button" is `IconButton`).
 * @param {{ name: string }} template
 * @returns {string}
 */
export function componentNameOf(template) {
    return template.name.split(/[^A-Za-z0-9]+/).filter(Boolean).map(word => word[0].toUpperCase() + word.slice(1)).join('');
}

/**
 * The tag of each mode id of the prop a template's element tag follows (`element.tagBy`), or null for a fixed tag: the export reads it from the mode a Title is in.
 * @param {any} template
 * @param {{ variables: Record<string, string | null> }} binding
 * @param {{ collections?: any[] }} variables
 * @returns {Record<string, string> | null}
 */
function tagMapOf(template, binding, variables) {
    const by = template.element.tagBy;
    if (!by) return null;
    const collection = (variables.collections || []).find(c => c.id === binding.variables[by.prop]);
    return Object.fromEntries((collection?.modes || []).map(m => [m.id, elementTagOf(template, m.name)]));
}

/**
 * The component and its stylesheet for a bound master. Refused (no files) when anything is unresolved, with the reasons.
 * @param {import('../templates/schema.js').TemplateSchema} template
 * @param {{ variables: Record<string, string | null> }} binding the master's binding
 * @param {{ collections?: any[], items?: any[] }} variables the document's variables
 * @param {string} name the component name, e.g. `Button`
 * @param {any} master the master's node: the root's layout comes from its fields
 * @param {(id: string) => any[]} childrenOf how to reach the master's subtree, for the label layer
 * @param {{ themes?: boolean }} [options] `themes`: the stylesheet also carries the rules of every theme mode but the first (Play); the export is not themed
 * @returns {{ files: Record<string, string> | null, problems: Record<string, unknown>[] }}
 */
export function generateComponent(template, binding, variables, name, master, childrenOf, options = {}) {
    if (!/^[A-Z][A-Za-z0-9]*$/.test(name)) throw new Error(`"${name}" is not a component name`);
    if (!master) throw new Error('generateComponent needs the master node');
    if (typeof childrenOf !== 'function') throw new Error('generateComponent needs a childrenOf lookup');
    /** @type {any[]} */
    const problems = [];
    const jsx = componentSource(template, name, problems, partWidthOf(master, childrenOf), tagMapOf(template, binding, variables), imageTileBases(template, master, childrenOf));
    const css = stylesheet(template, binding, variables, problems, master, childrenOf, options);
    if (problems.length) return { files: null, problems };
    return { files: { [`${name}.${template.slots?.length ? 'tsx' : 'jsx'}`]: jsx, [`${name}.css`]: css }, problems: [] };
}
