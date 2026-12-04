// A windowed page list: all pages up to 7; past that, 7 slots with the first and last page at the ends, one page either side of the current one, and
// an ellipsis (null) where pages are left out. The page is clamped to [1, count].
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clampPage, pageWindowOf, windowCountOf } from '../src/behavior-engine/box-window.js';

test('one page shows one slot, and five or seven pages show them all', () => {
    assert.deepEqual(pageWindowOf(1, 1), [1]);
    assert.deepEqual(pageWindowOf(5, 3), [1, 2, 3, 4, 5]);
    assert.deepEqual(pageWindowOf(7, 4), [1, 2, 3, 4, 5, 6, 7]);
    assert.deepEqual(pageWindowOf(0, 1), []);
});

test('eight pages: the start, the middle and the end windows', () => {
    assert.deepEqual(pageWindowOf(8, 1), [1, 2, 3, 4, 5, null, 8]);
    assert.deepEqual(pageWindowOf(8, 4), [1, 2, 3, 4, 5, null, 8]);
    assert.deepEqual(pageWindowOf(8, 5), [1, null, 4, 5, 6, 7, 8]);
    assert.deepEqual(pageWindowOf(8, 8), [1, null, 4, 5, 6, 7, 8]);
});

test('one hundred pages: start, middle and end', () => {
    assert.deepEqual(pageWindowOf(100, 1), [1, 2, 3, 4, 5, null, 100]);
    assert.deepEqual(pageWindowOf(100, 4), [1, 2, 3, 4, 5, null, 100]);
    assert.deepEqual(pageWindowOf(100, 5), [1, null, 4, 5, 6, null, 100]);
    assert.deepEqual(pageWindowOf(100, 50), [1, null, 49, 50, 51, null, 100]);
    assert.deepEqual(pageWindowOf(100, 97), [1, null, 96, 97, 98, 99, 100]);
    assert.deepEqual(pageWindowOf(100, 100), [1, null, 96, 97, 98, 99, 100]);
});

test('the window has a constant length for a page count, and the page is clamped to [1, count]', () => {
    for (const page of [1, 2, 10, 50, 99, 100]) assert.equal(pageWindowOf(100, page).length, windowCountOf(100));
    assert.equal(windowCountOf(100), 7);
    assert.equal(windowCountOf(3), 3);
    assert.equal(clampPage(100, 0), 1);
    assert.equal(clampPage(100, 250), 100);
    assert.equal(clampPage(100, NaN), 1);
    assert.deepEqual(pageWindowOf(100, 250), pageWindowOf(100, 100));
});
