// A count-driven box holds the count prop's whole number of items; anything else is zero.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { countOf, countPlan } from '../src/behavior-engine/box-count.js';

test('the count is a whole number of 1 or more, and anything else is 0', () => {
    assert.equal(countOf(5), 5);
    assert.equal(countOf(2.9), 2);
    assert.equal(countOf(0), 0);
    assert.equal(countOf(-3), 0);
    assert.equal(countOf(NaN), 0);
    assert.equal(countOf(Infinity), 0);
    assert.equal(countOf(undefined), 0);
});

test('the plan adds or removes exactly the difference', () => {
    assert.deepEqual(countPlan(2, 5), { add: 3, remove: 0 });
    assert.deepEqual(countPlan(5, 2), { add: 0, remove: 3 });
    assert.deepEqual(countPlan(3, 3), { add: 0, remove: 0 });
    assert.deepEqual(countPlan(4, undefined), { add: 0, remove: 4 });
});
