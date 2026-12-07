// Select's Open preview: a studio preview that takes the trigger's border to the brand colour. The canvas shows it; Play and the export never draw it; a
// disabled Select shows no preview at all.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { previewStateOf } from '../src/behavior-engine/preview.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { modelFor } from './helpers/box-template.js';

const select = TEMPLATES.get('antd-select');

test('Open is a declared preview state of Select that the Behavior panel lists, and it maps the trigger border to the brand token', () => {
    assert.deepEqual(select.previewStates.open, { 'trigger-border': 'border-open' });
    assert.deepEqual(select.studioPreviews, ['open']);
    assert.equal(previewStateOf(select, 'open', { disabled: false }), 'open');
});

test('a disabled Select shows the default state, not Open', () => {
    assert.equal(previewStateOf(select, 'open', { disabled: true }), 'default');
});

test('the export draws no Open rule: a studio preview is the canvas view only', () => {
    const model = modelFor(select);
    const out = generateComponent(model.template, model.binding, model.variables, 'Select', model.frame, id => model.created.filter(n => n.parentId === id));
    // The token itself is a variable of the base; what must not exist is a rule that swaps the trigger border while the root is open.
    assert.doesNotMatch(out.files['Select.css'], /data-open[^{]*\{[^}]*trigger-border/);
});
