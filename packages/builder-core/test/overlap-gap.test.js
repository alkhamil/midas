// A negative auto layout gap is never a CSS gap: the flex gap is 0 and the flow's children take it as a margin (Play and the export).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { flexOf, overlapMarginOf } from '../src/behavior-engine/layout.js';

test('a negative gap is a zero flex gap, and the overlap is a margin on the main axis', () => {
    const v = { layout: 'vertical', gap: -1 };
    assert.equal(flexOf(v, 2).rowGap, '0px');
    assert.deepEqual(overlapMarginOf(v), { marginTop: '-1px' });
    assert.deepEqual(overlapMarginOf({ layout: 'horizontal', gap: -2 }), { marginLeft: '-2px' });
});

test('no overlap for a positive gap or an auto gap', () => {
    assert.equal(overlapMarginOf({ layout: 'vertical', gap: 8 }), null);
    assert.equal(overlapMarginOf({ layout: 'vertical', gap: -1, gapAuto: true }), null);
});
