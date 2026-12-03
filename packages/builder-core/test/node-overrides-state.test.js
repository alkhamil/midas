// A layer bound to a persistent state's own token (a Tab's active indicator) is not copied inline by Play: the stylesheet draws the state, so a tab
// deselected in Play drops its brand colour. A designer's own variable on the same layer is still drawn.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { overrideStyleOf } from '../src/prototype/node-overrides.js';
import { cssVarOf } from '../src/behavior-engine/tokens.js';

const tab = TEMPLATES.get('antd-tab');
const variables = {
    collections: [{ id: 'c', modes: [{ id: 'm', name: 'Default' }] }],
    items: [
        { id: 'v-state', collectionId: 'c', name: 'indicator-active', type: 'color', values: { m: '#1677ff' } },
        { id: 'v-own', collectionId: 'c', name: 'brand-own', type: 'color', values: { m: '#ff0000' } },
    ],
};
const tokenVars = { [cssVarOf(tab.id, 'indicator')]: 'transparent' };
const modeOf = () => 'm';

test('a state-owned variable on a layer is not drawn inline', () => {
    const node = { vars: { 'fills.0': 'v-state' } };
    assert.deepEqual(overrideStyleOf({ template: tab, key: 'indicator', node, tokenVars, variables, modeOf }), {});
});

test("a designer's own variable on the same layer is still drawn inline", () => {
    const node = { vars: { 'fills.0': 'v-own' } };
    assert.deepEqual(overrideStyleOf({ template: tab, key: 'indicator', node, tokenVars, variables, modeOf }), { backgroundColor: '#ff0000' });
});
