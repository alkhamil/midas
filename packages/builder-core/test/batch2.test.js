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
    assert.deepEqual(get('antd-segment').toggle, { prop: 'selected', once: true, exclusive: true });
});

test('the Accordion Item opens its content in place: a header press, a flow popup, no ref, no key listener, and the content hidden unless open', () => {
    const item = get('antd-accordion-item');
    assert.deepEqual(item.press, [{ slot: 'header', toggleState: 'open' }]);
    assert.deepEqual(popupAttrsOf(item, 'contentBox'), { 'data-popup': 'data-open', 'data-popup-flow': '' });
    const { jsx, css } = exportOf(item, 'AccordionItem');
    assert.match(jsx, /const \[open, setOpen\] = useState\(false\);/);
    assert.doesNotMatch(jsx, /rootRef|nextOption|addEventListener/);
    assert.match(css, /\.antd-accordion-item:not\(\[data-open\]\) \.antd-accordion-item-contentBox \{ display: none; \}/);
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
