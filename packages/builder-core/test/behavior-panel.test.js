import { test } from 'node:test';
import assert from 'node:assert/strict';
import { masterPanel, instancePanel, setInstanceValue, clearsPreview, forgetCollection, planTemplateChange, planCollectionChange, applyPlan, pruneBehaviorData } from '../src/behavior-engine/panel.js';
import { createBinding } from '../src/behavior-engine/binding.js';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { buttonModel } from '../../../scripts/button-model.mjs';
import { inputModel } from '../../../scripts/input-model.mjs';
import { assertBehaviorData } from '../src/behavior-engine/document-check.js';

const button = TEMPLATES.get('button');
const variant = buttonModel({ colors: ['primary', 'danger'], variantModes: ['solid', 'outlined'] }).collections.find(c => c.name === 'Button Variant');
const size = { id: 'c-size', name: 'Button Size', modes: [{ id: 'sm', name: 'Small' }, { id: 'lg', name: 'Large' }] };
const theme = { id: 'c-theme', name: 'Theme', modes: [{ id: 'light', name: 'Light' }] };

const boundMaster = collections => ({ id: 'btn', name: 'Button', isInstance: false, behavior: createBinding(button, collections) });
const instanceOf = (behavior = { version: 2, props: {} }) => ({ id: 'i1', name: 'Save', isInstance: true, sourceId: 'btn', behavior });
const rowOf = (panel, prop) => panel.rows.find(r => r.prop === prop);

test('an unbound master shows no template and no rows, and the template list to pick from', () => {
    const panel = masterPanel({ id: 'btn', isInstance: false }, [variant, size]);
    assert.equal(panel.templateId, null);
    assert.deepEqual(panel.rows, []);
    assert.deepEqual(panel.templates, [{ id: 'button', name: 'Button' }, { id: 'input', name: 'Input' }, { id: 'formitem', name: 'FormItem' }, { id: 'list', name: 'List' }, { id: 'icon-button', name: 'Icon Button' }, { id: 'checkbox', name: 'Checkbox' }, { id: 'switch', name: 'Switch' }, { id: 'radio', name: 'Radio' }, { id: 'inputnumber', name: 'InputNumber' }, { id: 'antd-badge', name: 'Badge' }, { id: 'antd-tag', name: 'Tag' }, { id: 'antd-divider', name: 'Divider' }, { id: 'antd-avatar', name: 'Avatar' }, { id: 'antd-text', name: 'Text' }, { id: 'antd-title', name: 'Title' }, { id: 'antd-paragraph', name: 'Paragraph' }, { id: 'antd-link', name: 'Link' }, { id: 'antd-alert', name: 'Alert' }, { id: 'antd-toast', name: 'Toast' }, { id: 'antd-card', name: 'Card' }, { id: 'antd-dialog', name: 'Dialog' }, { id: 'antd-spin', name: 'Spin' }, { id: 'antd-empty', name: 'Empty' }, { id: 'antd-search', name: 'Search Field' }, { id: 'antd-statistic', name: 'Statistic' }, { id: 'antd-list-item', name: 'List Item' }, { id: 'antd-radio-group', name: 'Radio Group' }, { id: 'antd-pagination-item', name: 'Pagination Item' }, { id: 'antd-pagination', name: 'Pagination' }, { id: 'antd-select-option', name: 'Select Option' }, { id: 'antd-select', name: 'Select' }, { id: 'antd-breadcrumb-item', name: 'Breadcrumb Item' }, { id: 'antd-breadcrumb', name: 'Breadcrumb' }, { id: 'antd-tab', name: 'Tab' }, { id: 'antd-tabs', name: 'Tabs' }, { id: 'table-toolbar', name: 'Table Toolbar' }, { id: 'antd-skeleton', name: 'Skeleton' }, { id: 'antd-table-cell', name: 'Table Cell' }, { id: 'antd-table-row', name: 'Table Row' }, { id: 'antd-table', name: 'Table' }, { id: 'antd-nav-item', name: 'Nav Item' }, { id: 'antd-menu', name: 'Menu' }, { id: 'antd-header', name: 'Header' }, { id: 'antd-content', name: 'Content' }, { id: 'antd-footer', name: 'Footer' }, { id: 'antd-layout', name: 'Layout' }, { id: 'antd-dropdown-menu', name: 'Dropdown Menu' }, { id: 'antd-tooltip', name: 'Tooltip' }, { id: 'antd-popover', name: 'Popover' }, { id: 'antd-drawer', name: 'Drawer' }, { id: 'antd-segment', name: 'Segment' }, { id: 'antd-segmented', name: 'Segmented' }, { id: 'antd-accordion-item', name: 'Accordion Item' }, { id: 'antd-accordion', name: 'Accordion' }, { id: 'antd-step', name: 'Step' }, { id: 'antd-stepper', name: 'Stepper' }, { id: 'antd-rating-star', name: 'Rating Star' }, { id: 'antd-rating', name: 'Rating' }, { id: 'antd-slider', name: 'Slider' }, { id: 'antd-day-cell', name: 'Day Cell' }, { id: 'antd-calendar-row', name: 'Calendar Row' }, { id: 'antd-calendar', name: 'Calendar' }, { id: 'antd-time-option', name: 'Time Option' }, { id: 'antd-time-panel', name: 'Time Panel' }, { id: 'antd-date-picker', name: 'Date Picker' }, { id: 'antd-time-picker', name: 'Time Picker' }, { id: 'antd-progress', name: 'Progress' }, { id: 'antd-timeline-item', name: 'Timeline Item' }, { id: 'antd-timeline', name: 'Timeline' }, { id: 'antd-tree-node', name: 'Tree Node' }, { id: 'antd-tree', name: 'Tree' }]);
});

test('a master bound to Button lists its variable props, prefilled by auto-match (hit and miss)', () => {
    const panel = masterPanel(boundMaster([variant]), [variant]);
    assert.equal(panel.templateId, 'button');
    assert.equal(rowOf(panel, 'variant').collection, 'Variant');
    assert.equal(rowOf(panel, 'variant').collectionId, 'c-variant');
    assert.equal(rowOf(panel, 'variant').matched, true);
    assert.equal(rowOf(panel, 'size').collectionId, null);
    assert.equal(rowOf(panel, 'size').matched, false);
});

test('the component panel lists the icon slot needs first, driven by requires and the icons defs', () => {
    const master = boundMaster([variant, size]);
    assert.deepEqual(masterPanel(master, [variant, size]).needs.map(n => [n.prop, n.dimension, n.collection, n.collectionId, n.variables]), [
        ['hasIcon', 'variant', 'Variant', 'c-variant', ['fg', 'fg-disabled']],
        ['hasIcon', 'size', 'Size', 'c-size', ['iconSize']],
    ]);
});

test('an unbound icon need shows no collection, like an unbound dimension', () => {
    const master = boundMaster([variant]);
    const needs = masterPanel(master, [variant]).needs;
    assert.equal(needs.find(n => n.dimension === 'size').collectionId, null);
    assert.equal(needs.find(n => n.dimension === 'variant').collectionId, 'c-variant');
});

test('the master contract shows non-visual props, states and events, but no icon choice or placement', () => {
    const panel = masterPanel(boundMaster([variant]), [variant]);
    const names = panel.contract.props.map(p => p.name);
    assert.deepEqual(names, ['label', 'loading', 'disabled']);
    assert.deepEqual(panel.contract.persistentStates, ['disabled']);
    assert.deepEqual(panel.contract.previewStates, ['hover', 'active', 'focus']);
    assert.deepEqual(panel.contract.events.map(e => e.name), ['onClick', 'onHover', 'onFocus', 'onBlur']);
});

test('an instance shows its variable props with the bound modes, and literal props with their defaults', () => {
    const panel = instancePanel(instanceOf(), boundMaster([variant]), [variant], { variant: 'solid', size: null });
    const variantRow = rowOf(panel, 'variant');
    assert.equal(variantRow.kind, 'variable');
    assert.equal(variantRow.disabled, false);
    assert.deepEqual(variantRow.options, [{ id: 'solid', name: 'Solid' }, { id: 'outlined', name: 'Outlined' }]);
    assert.equal(rowOf(panel, 'label').value, 'Button');
    assert.equal(rowOf(panel, 'hasIcon').value, false);
    assert.equal(rowOf(panel, 'loading').value, false);
});

test('a variable prop whose collection is not bound is disabled with a hint', () => {
    const panel = instancePanel(instanceOf(), boundMaster([]), [], {});
    const sizeRow = rowOf(panel, 'size');
    assert.equal(sizeRow.disabled, true);
    assert.match(sizeRow.hint, /Size/);
});

test('visibleIf: the icon placement row is shown only while hasIcon is on, and a hidden value is not kept', () => {
    const master = boundMaster([variant]);
    let behavior = { version: 2, props: {} };
    assert.equal(rowOf(instancePanel(instanceOf(behavior), master, [variant], { variant: 'solid', size: null }), 'iconPlacement'), undefined);

    behavior = setInstanceValue(instanceOf(behavior), master, 'hasIcon', true);
    assert.equal(rowOf(instancePanel(instanceOf(behavior), master, [variant], { variant: 'solid', size: null }), 'iconPlacement').value, 'start');

    behavior = setInstanceValue(instanceOf(behavior), master, 'iconPlacement', 'end');
    behavior = setInstanceValue(instanceOf(behavior), master, 'hasIcon', false);
    assert.equal('iconPlacement' in behavior.props, false);
});

test('hasIcon is disabled while a collection it needs is unbound, naming the collection', () => {
    const master = boundMaster([variant]);
    const row = rowOf(instancePanel(instanceOf(), master, [variant], { variant: 'solid', size: null }), 'hasIcon');
    assert.equal(row.disabled, true);
    assert.match(row.hint, /Size/);
    const bound = boundMaster([variant, size]);
    const ok = rowOf(instancePanel(instanceOf(), bound, [variant, size], { variant: 'solid', size: 'sm' }), 'hasIcon');
    assert.equal(ok.disabled, false);
    assert.equal(ok.hint, '');
});

test('hasIcon off hides the icon rows; on shows them; toggling back and forth is lossless (undo/redo)', () => {
    const master = boundMaster([variant, size]);
    const modes = { variant: 'solid', size: 'sm' };
    const off = instancePanel(instanceOf(), master, [variant, size], modes);
    assert.equal(rowOf(off, 'iconPlacement'), undefined);
    assert.equal(rowOf(off, 'icon'), undefined);
    const before = { version: 2, props: {} };
    const onBehavior = setInstanceValue(instanceOf(before), master, 'hasIcon', true);
    assert.deepEqual(before, { version: 2, props: {} }, 'the input is not mutated');
    const on = instancePanel(instanceOf(onBehavior), master, [variant, size], modes);
    assert.equal(rowOf(on, 'iconPlacement').value, 'start');
    assert.deepEqual(rowOf(on, 'icon'), { prop: 'icon', kind: 'icon', slot: true, value: null, label: 'Icon start' });
    const back = setInstanceValue(instanceOf(onBehavior), master, 'hasIcon', false);
    const offAgain = instancePanel(instanceOf(back), master, [variant, size], modes);
    assert.equal(rowOf(offAgain, 'iconPlacement'), undefined);
    const redo = setInstanceValue(instanceOf(back), master, 'hasIcon', true);
    assert.equal(rowOf(instancePanel(instanceOf(redo), master, [variant, size], modes), 'iconPlacement').value, 'start');
});

test('the icon is a swap row, shown while hasIcon is on, with the id of the icon it shows', () => {
    const master = boundMaster([variant]);
    const off = instancePanel(instanceOf(), master, [variant], { variant: 'solid', size: null });
    assert.equal(rowOf(off, 'icon'), undefined);
    const on = instancePanel(instanceOf(setInstanceValue(instanceOf(), master, 'hasIcon', true)), master, [variant], { variant: 'solid', size: null });
    assert.deepEqual(rowOf(on, 'icon'), { prop: 'icon', kind: 'icon', slot: true, value: null, label: 'Icon start' });
    const chosen = instancePanel(instanceOf(setInstanceValue(instanceOf(setInstanceValue(instanceOf(), master, 'hasIcon', true)), master, 'icon', 'ic-check')), master, [variant], { variant: 'solid', size: null });
    assert.equal(rowOf(chosen, 'icon').value, 'ic-check');
});

test('disabled and readOnly are mutually exclusive: turning one on turns the other off', () => {
    const inputMaster = { id: 'in', name: 'Input', isInstance: false, behavior: { version: 2, templateId: 'input' } };
    const ro = setInstanceValue(instanceOf(), inputMaster, 'readOnly', true);
    assert.equal(ro.props.readOnly, true);
    assert.equal(ro.props.disabled, false);
    const dis = setInstanceValue(instanceOf(ro), inputMaster, 'disabled', true);
    assert.equal(dis.props.disabled, true);
    assert.equal(dis.props.readOnly, false);
});

test('turning readOnly or disabled on fills an empty text, and never overwrites or removes', () => {
    const inputMaster = { id: 'in', name: 'Input', isInstance: false, behavior: { version: 2, templateId: 'input' } };
    assert.equal(setInstanceValue(instanceOf(), inputMaster, 'readOnly', true).props.value, 'Text input');
    assert.equal(setInstanceValue(instanceOf(), inputMaster, 'disabled', true).props.placeholder, 'Enter text input');
    const kept = setInstanceValue(instanceOf({ version: 2, props: { value: 'Max' } }), inputMaster, 'readOnly', true);
    assert.equal(kept.props.value, 'Max', 'an existing value is kept');
    const keptHolder = setInstanceValue(instanceOf({ version: 2, props: { placeholder: 'Search' } }), inputMaster, 'disabled', true);
    assert.equal(keptHolder.props.placeholder, 'Search', 'an existing placeholder is kept');
    const off = setInstanceValue(instanceOf({ version: 2, props: { readOnly: true, value: 'Text input' } }), inputMaster, 'readOnly', false);
    assert.equal(off.props.value, 'Text input', 'turning off removes nothing');
});

test('turning on a clearsPreview prop clears the panel preview; other props do not', () => {
    const button = TEMPLATES.get('button');
    assert.equal(clearsPreview(button, 'loading'), true);
    assert.equal(clearsPreview(button, 'disabled'), true);
    assert.equal(clearsPreview(button, 'label'), false);
    assert.equal(clearsPreview(button, 'hasIcon'), false);
    assert.equal(clearsPreview(button, 'no-such-prop'), false);
});

test('loading and disabled are mutually exclusive: turning one on turns the other off', () => {
    const master = boundMaster([variant]);
    const loading = setInstanceValue(instanceOf(), master, 'loading', true);
    assert.equal(loading.props.loading, true);
    assert.equal(loading.props.disabled, false);
    const disabled = setInstanceValue(instanceOf(loading), master, 'disabled', true);
    assert.equal(disabled.props.disabled, true);
    assert.equal(disabled.props.loading, false);
    const off = setInstanceValue(instanceOf(disabled), master, 'loading', false);
    assert.equal(off.props.loading, false);
    assert.equal(off.props.disabled, true, 'turning one off leaves the other alone');
});

test('writing a literal value on an instance goes to the instance store only', () => {
    const master = boundMaster([variant]);
    const before = JSON.stringify(master.behavior);
    const next = setInstanceValue(instanceOf(), master, 'label', 'Save');
    assert.equal(next.props.label, 'Save');
    assert.equal(JSON.stringify(master.behavior), before);
});

test('a variable prop is an Appearance mode: writing it on an instance is refused', () => {
    assert.throws(() => setInstanceValue(instanceOf(), boundMaster([variant]), 'variant', 'outlined'), /is an Appearance mode/);
});

test('planning a collection for a variable prop binds it, and clearing it unbinds it', () => {
    const master = { id: 'btn', isInstance: false, behavior: createBinding(button, [variant]) };
    assert.equal(planCollectionChange(master, 'size', 'c-size', [variant, size]).binding.variables.size, 'c-size');
    assert.equal(planCollectionChange(master, 'size', null, [variant, size]).binding.variables.size, null);
});

test('planning a template binds the master (auto-matched); planning none unbinds it', () => {
    const bound = planTemplateChange({ id: 'btn', component: true }, [], 'button', [variant, size, theme]).binding;
    assert.equal(bound.templateId, 'button');
    assert.equal(bound.variables.variant, 'c-variant');
    assert.equal(planTemplateChange({ id: 'btn', component: true, behavior: bound }, [], null, [variant]).binding, undefined);
});

test('deleting a collection unbinds it from its masters; instance literal values stay', () => {
    const master = { id: 'btn', component: true, behavior: createBinding(button, [variant]) };
    const inst = { id: 'i1', isInstance: true, sourceId: 'btn', behavior: { version: 2, props: { label: 'Save' } } };
    forgetCollection([master, inst], 'c-variant');
    assert.equal(master.behavior.variables.variant, null);
    assert.equal(inst.behavior.props.label, 'Save');
});

test('deleting a collection clears the node bindings to its variables, keeping the others', () => {
    const master = { id: 'btn', component: true, behavior: createBinding(button, [variant]), vars: { 'fills.0': 'v-bg', radius: 'other' } };
    forgetCollection([master], 'c-variant', [{ id: 'v-bg', collectionId: 'c-variant' }]);
    assert.equal(master.behavior.variables.variant, null);
    assert.deepEqual(master.vars, { radius: 'other' });
});

test('a template change plans the unbinding and clears each instance value through the store', () => {
    const master = { id: 'btn', component: true, behavior: createBinding(button, [variant]) };
    const inst = { id: 'i1', isInstance: true, sourceId: 'btn', behavior: { version: 2, props: { variant: 'outlined', label: 'Save' } } };
    const plan = planTemplateChange(master, [inst], null, [variant]);
    assert.equal(plan.changed, true);
    assert.equal(plan.binding, undefined);
    assert.deepEqual(plan.updates, [{ node: inst, behavior: undefined }]);
});

test('choosing the template the master already has plans nothing', () => {
    const master = { id: 'btn', component: true, behavior: createBinding(button, [variant]) };
    const inst = { id: 'i1', isInstance: true, sourceId: 'btn', behavior: { version: 2, props: { variant: 'outlined' } } };
    assert.deepEqual(planTemplateChange(master, [inst], 'button', [variant]), { changed: false, binding: undefined, updates: [] });
});

test('binding a component to Input plans the fixed width once; anything else plans no width', () => {
    const model = inputModel({});
    const master = { id: 'm', component: true, w: 200, layoutSizingH: 'hug' };
    const plan = planTemplateChange(master, [], 'input', model.collections);
    assert.deepEqual(plan.size, { w: 343, layoutSizingH: 'fixed' });
    applyPlan(master, plan);
    assert.equal(master.w, 343);
    assert.equal(master.layoutSizingH, 'fixed');
    master.w = 500;
    assert.equal(planTemplateChange(master, [], 'input', model.collections).changed, false);
    assert.deepEqual(planTemplateChange({ id: 'm', component: true, w: 200 }, [], 'button', [variant, size, theme]).size ?? null, null);
});

test('a collection change plans only the binding: instance literal values and Appearance modes are untouched', () => {
    const master = { id: 'btn', component: true, behavior: createBinding(button, [variant]) };
    const replacement = { id: 'c-variant-2', name: 'Variant', modes: [{ id: 'primary', name: 'Primary' }] };
    const plan = planCollectionChange(master, 'variant', 'c-variant-2', [replacement]);
    assert.equal(plan.binding.variables.variant, 'c-variant-2');
    assert.deepEqual(plan.updates, []);
});

test('applying a plan writes the binding and nothing else', () => {
    const master = { id: 'btn', component: true, behavior: createBinding(button, [variant]) };
    const inst = { id: 'i1', isInstance: true, sourceId: 'btn', varModes: { 'c-variant': 'outlined' }, behavior: { version: 2, props: { label: 'Save' } } };
    const replacement = { id: 'c-variant-2', name: 'Variant', modes: [{ id: 'primary', name: 'Primary' }] };
    applyPlan(master, planCollectionChange(master, 'variant', 'c-variant-2', [replacement]));
    assert.equal(master.behavior.variables.variant, 'c-variant-2');
    assert.deepEqual(inst.behavior, { version: 2, props: { label: 'Save' } });
    assert.deepEqual(inst.varModes, { 'c-variant': 'outlined' });
});

test('a change over every page: an instance on a page that was not open is consistent after save and reopen', () => {
    const master = { id: 'btn', component: true, behavior: createBinding(button, [variant]) };
    const onPageTwo = { id: 'i2', isInstance: true, sourceId: 'btn', behavior: { version: 2, props: { label: 'Save' } } };
    const page1 = [master], page2 = [onPageTwo];
    const replacement = { id: 'c-variant-2', name: 'Variant', modes: [{ id: 'primary', name: 'Primary' }] };
    applyPlan(master, planCollectionChange(master, 'variant', 'c-variant-2', [replacement]));
    const reopened = JSON.parse(JSON.stringify({ variables: { collections: [replacement] }, pages: [{ id: 'p1', nodes: page1 }, { id: 'p2', nodes: page2 }] }));
    assert.doesNotThrow(() => assertBehaviorData(reopened));
    assert.deepEqual(reopened.pages[1].nodes[0].behavior, { version: 2, props: { label: 'Save' } });
});

test('after a library update removes a collection, the bindings to it are cleared; instance values stay', () => {
    const master = { id: 'btn', component: true, behavior: createBinding(button, [variant]) };
    const onPageTwo = { id: 'i2', isInstance: true, sourceId: 'btn', behavior: { version: 2, props: { label: 'Save' } } };
    const nodes = [master, onPageTwo];
    pruneBehaviorData(nodes, [variant]);
    assert.equal(master.behavior.variables.variant, 'c-variant');
    pruneBehaviorData(nodes, []);
    assert.equal(master.behavior.variables.variant, null);
    assert.equal(onPageTwo.behavior.props.label, 'Save');
});


test('placement end shows only the Icon end row, start shows only Icon start', () => {
    const master = boundMaster([variant, size]);
    const modes = { variant: 'solid', size: 'sm' };
    const on = instanceOf(setInstanceValue(instanceOf(), master, 'hasIcon', true));
    const placedEnd = instanceOf(setInstanceValue(on, master, 'iconPlacement', 'end'));
    const end = instancePanel(placedEnd, master, [variant, size], modes);
    assert.equal(rowOf(end, 'icon'), undefined);
    assert.equal(rowOf(end, 'iconEnd').label, 'Icon end');
    const placedStart = instanceOf(setInstanceValue(on, master, 'iconPlacement', 'start'));
    const start = instancePanel(placedStart, master, [variant, size], modes);
    assert.equal(rowOf(start, 'iconEnd'), undefined);
    assert.equal(rowOf(start, 'icon').label, 'Icon start');
});
