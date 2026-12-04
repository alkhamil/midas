// Where the Tab's padding and the Tabs' stacking live: the row holds the padding (the card's padding swaps there), the root holds none,
// and the Tabs stack first on top by default.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TAB } from '../src/templates/tab.js';
import { TABS } from '../src/templates/tabs.js';

test('the Tab row holds the horizontal and vertical padding; the root holds no padding', () => {
    assert.equal(TAB.display.row.paddingX, 'paddingX');
    assert.equal(TAB.display.row.paddingY, 'paddingY');
    assert.equal(TAB.display.root.paddingX, undefined);
    assert.equal(TAB.persistentStates.card.tokens.paddingX, 'paddingXCard');
});

test('the Tabs stack first on top by default', () => {
    assert.equal(TABS.rootReverseZ, true);
});

test('the export stacks the Tabs children by place while the master is first on top, and not after it is flipped', async () => {
    const { generateComponent } = await import('../src/behavior-engine/codegen.js');
    const { modelFor } = await import('./helpers/box-template.js');
    const model = modelFor(TABS);
    const css = master => generateComponent(TABS, model.binding, model.variables, TABS.name, master, id => model.created.filter(n => n.parentId === id)).files[`${TABS.name}.css`];
    const first = css(model.frame), last = css({ ...model.frame, layoutReverseZ: false });
    assert.match(first, /z-index: 2;/, 'the items box is above the baseline');
    assert.match(first, /z-index: 1;/, 'the baseline is below it');
    assert.doesNotMatch(last, /z-index: \d;/, 'Last on top: no stacking rule');
});
