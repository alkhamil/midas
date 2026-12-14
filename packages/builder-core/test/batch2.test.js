// Segmented, Accordion and Stepper (Modula batch 2, P1): each pair of container and item, the exclusive selection, the flow popup of an accordion item, and a step's status.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { templateDependencies } from '../src/behavior-engine/design-system.js';
import { popupAttrsOf } from '../src/behavior-engine/display.js';
import { openPopups, closeOutsidePopups } from '../src/prototype/popup.js';
import { modelFor, instanceFor } from './helpers/box-template.js';

const get = id => TEMPLATES.get(id);
const layers = (template, props) => instanceFor(modelFor(template), props).slice(1).map(n => n.behavior?.slot ?? n.behavior?.group ?? n.propBind?.slot ?? n.name);
const exportOf = (template, name) => {
    const model = modelFor(template);
    const out = generateComponent(template, model.binding, model.variables, name, model.frame, id => model.created.filter(n => n.parentId === id));
    assert.deepEqual(out.problems, []);
    return { jsx: out.files[`${name}.tsx`] ?? out.files[`${name}.jsx`], css: out.files[`${name}.css`] };
};

test('every schema is valid and each container depends on its item', () => {
    const all = [...TEMPLATES.values()];
    for (const id of ['antd-segment', 'antd-segmented', 'antd-accordion-item', 'antd-accordion', 'antd-step', 'antd-stepper']) assert.deepEqual(validateTemplateSchema(get(id)), [], id);
    assert.deepEqual(templateDependencies(get('antd-segmented'), all), ['antd-segment']);
    assert.deepEqual(templateDependencies(get('antd-accordion'), all), ['antd-accordion-item']);
    assert.deepEqual(templateDependencies(get('antd-stepper'), all), ['antd-step']);
});

test('the Segmented starts with three Segments, keeps one selected, and a Segment selects exclusively in its box', () => {
    const [items] = get('antd-segmented').slots;
    assert.equal(items.start, 3);
    assert.equal(items.selected, 'selected');
    assert.deepEqual(items.accepts, ['antd-segment']);
    assert.deepEqual(get('antd-segment').toggle, { prop: 'selected', once: true, exclusive: true, glideFill: true });
});

test('the Accordion Item opens its content in place: a header press, a flow popup, no ref, no key listener, and the content hidden unless open', () => {
    const item = get('antd-accordion-item');
    assert.deepEqual(item.press, [{ slot: 'header', toggleState: 'open', initial: 'defaultOpen', exclusive: 'single' }]);
    assert.deepEqual(popupAttrsOf(item, 'contentBox'), { 'data-popup': 'data-open', 'data-popup-flow': '' });
    const { jsx, css } = exportOf(item, 'AccordionItem');
    assert.match(jsx, /const \[open, setOpen\] = useState\(defaultOpen\);/);
    assert.doesNotMatch(jsx, /rootRef|nextOption|addEventListener/);
    assert.match(css, /\.antd-accordion-item:not\(\[data-open\]\) \.antd-accordion-item-contentBox \{ display: none; opacity: 0;/);
    assert.doesNotMatch(css, /contentBox \{ position: absolute/);
});

test('a flow popup is not a popup in Play: an outside click and the keys leave it alone', () => {
    const attrs = { 'data-press-root': '', 'data-open': '' };
    const node = (a, parent) => {
        const n = { a: { ...a }, parent, kids: [], hasAttribute: k => k in n.a, getAttribute: k => n.a[k] ?? null, removeAttribute: k => { delete n.a[k]; }, closest: sel => { for (let c = n; c; c = c.parent) if (sel.slice(1, -1) in c.a) return c; return null; }, contains: t => { for (let c = t; c; c = c.parent) if (c === n) return true; return false; }, querySelectorAll: sel => { const out = []; const walk = x => x.kids.forEach(k => { if (sel.slice(1, -1) in k.a) out.push(k); walk(k); }); walk(n); return out; } };
        parent?.kids.push(n);
        return n;
    };
    const root = node(attrs, null);
    const box = node({ 'data-popup': 'data-open', 'data-popup-flow': '' }, root);
    assert.deepEqual(openPopups(root), []);
    closeOutsidePopups(root, node({}, null));
    assert.ok(root.hasAttribute('data-open'), 'the item stays open');
    assert.ok(box);
});

test('the Accordion Item has a leading icon and a chevron at the end, or the start with Flip icon, and the Appearance changes its card', () => {
    const item = get('antd-accordion-item');
    const end = layers(item, { chevron: true, chevronPlacement: 'end', hasIcon: true });
    assert.ok(end.includes('chevronEnd') && !end.includes('chevronStart') && end.includes('leading'));
    const start = layers(item, { chevron: true, chevronPlacement: 'start', hasIcon: false });
    assert.ok(start.includes('chevronStart') && !start.includes('chevronEnd') && !start.includes('leading'));
    assert.deepEqual(item.props.appearance.modes, ['box', 'underline']);
    assert.deepEqual(item.tokenRoles.borderLeftWidth, { box: 'border-width', underline: 'border-width-none' });
});

test('a Step shows its number until it is completed, then a check; the status picks the colours and the connector', () => {
    const step = get('antd-step');
    const open = layers(step, { status: 'upcoming' });
    assert.ok(open.includes('number') && !open.includes('check'));
    const done = layers(step, { status: 'completed' });
    assert.ok(done.includes('check') && !done.includes('number'));
    assert.deepEqual(Object.keys(step.persistentStates), ['current', 'completed', 'error']);
    assert.equal(step.persistentStates.completed.tokens['connector-bg'], 'connector-bg-completed');
    assert.equal(step.props.status.default, 'upcoming');
    const off = layers(step, { connector: false });
    assert.ok(!off.includes('connector'));
});

// ---- the parts that were open after batches 1 and 2 ----

import { statusesByIndex } from '../src/behavior-engine/box-status.js';
import { applyPress } from '../src/prototype/press.js';
import { playRootOf } from './helpers/play-root.js';

/** A minimal element for press.js: attributes, a parent and its children. */
function pel(attrs = {}, parent = null) {
    const node = {
        a: { ...attrs }, parentElement: parent, children: [],
        hasAttribute: n => n in node.a, getAttribute: n => (n in node.a ? node.a[n] : null),
        setAttribute: (n, v) => { node.a[n] = v; }, removeAttribute: n => { delete node.a[n]; },
        closest(sel) { for (let c = node; c; c = c.parentElement) if (sel.slice(1, -1) in c.a) return c; return null; },
        querySelectorAll: () => [], querySelector: () => null,
    };
    parent?.children.push(node);
    return node;
}

test('the Drawer width is a prop of 320, 400 or 480 that writes the root width', () => {
    const drawer = get('antd-drawer');
    assert.deepEqual(drawer.props.width.options, ['sm', 'md', 'lg']);
    assert.deepEqual(drawer.props.width.node.values, { sm: 320, md: 400, lg: 480 });
    assert.equal(drawer.props.width.default, 'md');
});

test('the Segmented full width fills its parent and each Segment fills its share', () => {
    const seg = get('antd-segmented'), item = get('antd-segment');
    assert.deepEqual(seg.props.fullWidth.node, { key: 'root', field: 'widthSizing', values: { true: 'fill', false: 'hug' } });
    assert.deepEqual(seg.slots[0].propagate, { fullWidth: 'fill' });
    assert.deepEqual(item.props.fill.node, { key: 'root', field: 'widthSizing', values: { true: 'fill', false: 'hug' } });
    assert.equal(seg.anatomy.find(s => s.id === 'itemsBox').fill, true);
});

test('the Accordion chevron turns while the item is open, over the Motion tokens, and keeps its turn under reduced motion', () => {
    const { css } = exportOf(get('antd-accordion-item'), 'AccordionItem');
    assert.match(css, /\.antd-accordion-item\[data-open\] \.antd-accordion-item-chevronStart, \.antd-accordion-item\[data-open\] \.antd-accordion-item-chevronEnd \{ transform: rotate\(180deg\); \}/);
    assert.match(css, /transition: transform var\(--motion-duration-slow\) var\(--motion-easing-in-out\)/);
    assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{[^}]*transition: none;/);
});

test('an Accordion Item starts open when Default open is on, and says it is exclusive when Single open is on', () => {
    const item = get('antd-accordion-item');
    const open = playRootOf(item, { defaultOpen: true, single: true }).root.attrs;
    assert.equal(open['data-open'], true);
    assert.equal(open['data-press-exclusive'], 'data-open');
    const closed = playRootOf(item, {}).root.attrs;
    assert.ok(!('data-open' in closed) && !('data-press-exclusive' in closed));
    assert.equal(get('antd-accordion').slots[0].propagate.single, 'single');
});

test('opening an exclusive item closes its exclusive siblings in Play; a plain sibling is left alone', () => {
    const list = pel();
    const make = (extra = {}) => { const root = pel({ 'data-press-root': '', 'data-open': '', ...extra }, list); return { root, header: pel({ 'data-press': 'toggle', 'data-press-attr': 'data-open' }, root) }; };
    const a = make({ 'data-press-exclusive': 'data-open' }), b = make({ 'data-press-exclusive': 'data-open' }), c = make();
    a.root.removeAttribute('data-open');
    assert.equal(applyPress(a.header), true);
    assert.ok(a.root.hasAttribute('data-open'), 'the clicked item opens');
    assert.ok(!b.root.hasAttribute('data-open'), 'the exclusive sibling closes');
    assert.ok(c.root.hasAttribute('data-open'), 'a sibling that is not exclusive stays');
});

test('statuses follow the current index by place, an error step keeps it, and a negative index leaves the steps alone', () => {
    assert.deepEqual(statusesByIndex(1, ['upcoming', 'upcoming', 'upcoming']), ['completed', 'current', 'upcoming']);
    assert.deepEqual(statusesByIndex(2, ['completed', 'error', 'upcoming']), ['completed', 'error', 'current']);
    assert.deepEqual(statusesByIndex(-1, ['error', 'current']), ['error', 'current']);
    assert.deepEqual(statusesByIndex(NaN, ['current']), ['current']);
});

test('the Stepper has an orientation that lays out its box and passes vertical to its steps, and a current index that sets their status', () => {
    const stepper = get('antd-stepper');
    assert.deepEqual(stepper.props.orientation.node, { key: 'itemsBox', field: 'layout' });
    assert.deepEqual(stepper.slots[0].propagate, { orientation: { prop: 'vertical', is: 'vertical' } });
    assert.deepEqual(stepper.slots[0].statusBy, { current: 'current', prop: 'status' });
    assert.equal(stepper.props.current.default, 0);
});

test('a Step puts its connector after the text, or under the indicator while vertical, and may carry a badge', () => {
    const step = get('antd-step');
    const flat = layers(step, { vertical: false, connector: true });
    assert.ok(flat.includes('connector') && !flat.includes('connectorV'));
    const tall = layers(step, { vertical: true, connector: true });
    assert.ok(tall.includes('connectorV') && !tall.includes('connector'));
    assert.ok(!layers(step, { connector: false, vertical: true }).includes('connectorV'));
    assert.ok(!layers(step, { hasBadge: false }).includes('badgeBox'));
    assert.ok(layers(step, { hasBadge: true }).includes('badgeBox'));
    assert.deepEqual(step.slots[0].accepts, ['antd-badge']);
    assert.equal(step.anatomy.find(s => s.id === 'connectorV').parent, 'rail');
    assert.deepEqual(templateDependencies(step, [...TEMPLATES.values()]), ['antd-badge']);
});
