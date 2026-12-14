import test from 'node:test';
import assert from 'node:assert/strict';
import { popupOffsetOf } from '../src/behavior-engine/popup-frame.js';

test('a top popup sits centred above its root, the gap between them', () => {
    assert.deepEqual(popupOffsetOf('top', { w: 90, h: 32 }, { w: 160, h: 28 }, 8), { x: -35, y: -36 });
});

test('a placement the canvas does not place yet gives no offset', () => {
    assert.equal(popupOffsetOf('bottom', { w: 90, h: 32 }, { w: 160, h: 28 }, 8), null);
});
