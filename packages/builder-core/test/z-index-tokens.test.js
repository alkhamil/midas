// P0 Z-index (docs/prioritas-p0-p3.md §3.1): one global collection of overlay layers, modal above drawer above popover; the popup rules read
// them as :root custom properties, never as a literal.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { modelFor } from './helpers/box-template.js';
import { ANT_MAP, staticPlan } from '../src/base-tokens/importer.js';
import { generateComponent, zRootCss } from '../src/behavior-engine/codegen.js';
import { BASE_SNAPSHOT, planFromSnapshot } from '../src/index.js';

const model = modelFor(TEMPLATES.get('antd-select'));

test('the mapping holds the six layers in Base, and modal is above drawer, above popover, above dropdown', () => {
    const plan = staticPlan(ANT_MAP);
    const z = Object.fromEntries(plan.items.filter(i => i.collection === 'Z-index').map(i => [i.name, i.values.Base.literal]));
    assert.deepEqual(Object.keys(z), ['z-dropdown', 'z-popover', 'z-drawer', 'z-modal', 'z-toast', 'z-tooltip']);
    assert.ok(z['z-modal'] > z['z-drawer'] && z['z-drawer'] > z['z-popover'] && z['z-popover'] > z['z-dropdown']);
    assert.deepEqual(plan.collections.find(c => c.name === 'Z-index'), { name: 'Z-index', modes: ['Base'] });
});

test('the committed snapshot holds the same six numbers', () => {
    const items = planFromSnapshot(BASE_SNAPSHOT).items.filter(i => i.collection === 'Z-index');
    assert.deepEqual(items.map(i => [i.name, i.type]), ['z-dropdown', 'z-popover', 'z-drawer', 'z-modal', 'z-toast', 'z-tooltip'].map(n => [n, 'number']));
});

test(':root takes the layers of the document as plain numbers, and names a missing one as a problem', () => {
    const variables = { collections: [{ id: 'z', name: 'Z-index', modes: [{ id: 'base', name: 'Base' }] }], items: [{ id: 'a', collectionId: 'z', name: 'z-dropdown', values: { base: 1000 } }] };
    const problems = [];
    const css = zRootCss(variables, problems);
    assert.match(css, /^:root \{\n {2}--z-dropdown: 1000;\n\}/);
    assert.deepEqual(problems.map(p => p.variable), ['Z-index/z-popover', 'Z-index/z-drawer', 'Z-index/z-modal', 'Z-index/z-toast', 'Z-index/z-tooltip']);
});

test('the Select export stacks its options box on the dropdown layer and carries the :root block', () => {
    const css = generateComponent(TEMPLATES.get('antd-select'), model.binding, model.variables, 'Select', model.frame, id => model.created.filter(n => n.parentId === id)).files['Select.css'];
    assert.match(css, /\.antd-select-optionsBox \{ position: absolute; z-index: var\(--z-dropdown\);/);
    assert.match(css, /:root \{\n[^}]*--z-dropdown: 1000;/);
    assert.doesNotMatch(css, /z-index: \d/, 'no literal layer in the sheet');
});
