import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GRID_COLUMNS, gridColumnsOf, colSpanOf, colSpanPatch, gridPlacement, gridColumnWidth, gridSpanWidth } from '../src/geometry/grid.js';

test('a grid frame has 12 or 4 columns, 12 when none is set', () => {
    assert.deepEqual(GRID_COLUMNS, [12, 4]);
    assert.equal(gridColumnsOf({ layout: 'grid' }), 12);
    assert.equal(gridColumnsOf({ layout: 'grid', gridCols: 4 }), 4);
    for (const bad of [0, 2, 8, 24, '12', 4.5]) assert.throws(() => gridColumnsOf({ layout: 'grid', gridCols: bad }), RangeError);
});

test('a child with no colSpan takes the whole row, any number is clamped to 1..columns', () => {
    assert.equal(colSpanOf({}, 12), 12);
    assert.equal(colSpanOf({}, 4), 4);
    assert.equal(colSpanOf({ colSpan: 6 }, 12), 6);
    assert.equal(colSpanOf({ colSpan: 6 }, 4), 4);
    assert.equal(colSpanOf({ colSpan: 0 }, 12), 1);
    assert.equal(colSpanOf({ colSpan: 2.6 }, 12), 3);
});

test('a full row is stored as no colSpan, never as the column count', () => {
    assert.equal(colSpanPatch(12, 12), undefined);
    assert.equal(colSpanPatch(20, 4), undefined);
    assert.equal(colSpanPatch(4, 12), 4);
    assert.equal(colSpanPatch(-3, 12), 1);
});

test('children fill a row in order and wrap when the next span does not fit', () => {
    const kids = [{ colSpan: 6 }, { colSpan: 6 }, { colSpan: 8 }, { colSpan: 5 }, {}];
    assert.deepEqual(gridPlacement(kids, 12), [
        { col: 0, row: 0, span: 6 },
        { col: 6, row: 0, span: 6 },
        { col: 0, row: 1, span: 8 },
        { col: 0, row: 2, span: 5 },
        { col: 0, row: 3, span: 12 },
    ]);
});

test('a four column grid clamps spans and stacks full rows', () => {
    assert.deepEqual(gridPlacement([{ colSpan: 2 }, { colSpan: 2 }, { colSpan: 6 }, {}], 4), [
        { col: 0, row: 0, span: 2 },
        { col: 2, row: 0, span: 2 },
        { col: 0, row: 1, span: 4 },
        { col: 0, row: 2, span: 4 },
    ]);
    assert.deepEqual(gridPlacement([], 12), []);
});

test('columns share the inner width less the gutters, a span adds the gutters it covers', () => {
    const colW = gridColumnWidth(1200, 12, 24);
    assert.equal(colW, (1200 - 24 * 11) / 12);
    assert.equal(gridSpanWidth(12, colW, 24), 1200);
    assert.equal(gridSpanWidth(1, colW, 24), colW);
    assert.equal(gridSpanWidth(6, colW, 24), 6 * colW + 5 * 24);
    assert.equal(gridColumnWidth(10, 4, 24), 0);
});
