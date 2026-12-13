// Progress, Timeline and Tree (Modula batch 4, P2): the schemas, their item dependencies, and the ratio fill of a rail with no thumb.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { templateDependencies } from '../src/behavior-engine/design-system.js';
import { modelFor } from './helpers/box-template.js';

const get = id => TEMPLATES.get(id);

test('every schema is valid and each container depends on its item', () => {
    const all = [...TEMPLATES.values()];
    for (const id of ['antd-progress', 'antd-timeline-item', 'antd-timeline', 'antd-tree-node', 'antd-tree']) assert.deepEqual(validateTemplateSchema(get(id)), [], id);
    assert.deepEqual(templateDependencies(get('antd-timeline'), all), ['antd-timeline-item']);
    assert.deepEqual(templateDependencies(get('antd-tree'), all), ['antd-tree-node']);
});

test('the Progress fill is a share of the whole rail: no thumb room is taken off', () => {
    const model = modelFor(get('antd-progress'));
    const out = generateComponent(get('antd-progress'), model.binding, model.variables, 'Progress', model.frame, id => model.created.filter(n => n.parentId === id));
    assert.deepEqual(out.problems, []);
    assert.match(out.files['Progress.css'], /\.antd-progress-fill \{ width: calc\(\(100% - 0px\) \* var\(--antd-progress-ratio-fill\)\); \}/);
});

test('the Tree starts with four nodes, the first selected; a Tree Node selects exclusively', () => {
    const [items] = get('antd-tree').slots;
    assert.equal(items.start, 4);
    assert.equal(items.selected, 'selected');
    assert.deepEqual(get('antd-tree-node').toggle, { prop: 'selected', once: true, exclusive: true });
});
