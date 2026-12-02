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
