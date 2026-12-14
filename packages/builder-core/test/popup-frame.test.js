import test from 'node:test';
import assert from 'node:assert/strict';
import { popupOffsetOf } from '../src/behavior-engine/popup-frame.js';

// A root 90 x 32 with a 160 x 28 box and an 8 gap: the offsets each placement gives.
const at = placement => popupOffsetOf(placement, { w: 90, h: 32 }, { w: 160, h: 28 }, 8);

test('a top popup sits centred above its root, the gap between them', () => {
    assert.deepEqual(at('top'), { x: -35, y: -36 });
});

test('the corners align the box to the root\'s edge, on the same side as the centred ones', () => {
    assert.deepEqual(at('top-left'), { x: 0, y: -36 });
    assert.deepEqual(at('top-right'), { x: -70, y: -36 });
    assert.deepEqual(at('bottom-left'), { x: 0, y: 40 });
    assert.deepEqual(at('bottom-right'), { x: -70, y: 40 });
});

test('bottom, left and right sit on their side, the box centred across it', () => {
    assert.deepEqual(at('bottom'), { x: -35, y: 40 });
    assert.deepEqual(at('left'), { x: -168, y: 2 });
    assert.deepEqual(at('right'), { x: 98, y: 2 });
});

test('auto draws as top: Play measures the room and may flip it', () => {
    assert.deepEqual(at('auto'), at('top'));
});

test('an unknown placement gives no offset', () => {
    assert.equal(at('middle'), null);
});
