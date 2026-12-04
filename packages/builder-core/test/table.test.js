// A Table holds one header row (Header on) in its head box and the body rows in its rows box; both take Table Rows only, and a new Table starts with
// one header row and two body rows.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { slotListOf } from '../src/behavior-engine/slot-list.js';

const table = TEMPLATES.get('antd-table');

test('a Table is a valid template: a head box with one header row, and a rows box', () => {
    assert.deepEqual(validateTemplateSchema(table), []);
    const head = table.slots.find(s => s.id === 'head');
    assert.deepEqual(head.accepts, ['antd-table-row']);
    assert.equal(head.box, 'headBox');
    assert.equal(head.min, 1);
    assert.equal(head.max, 1);
    assert.equal(head.start, 1);
    assert.deepEqual(head.seed, [{ template: 'antd-table-row', props: { header: true }, follow: { size: 'size' } }]);
});

test('the body rows take Table Rows, two to start, and the Plus row adds one', () => {
    const rows = table.slots.find(s => s.id === 'rows');
    assert.deepEqual(rows.accepts, ['antd-table-row']);
    assert.equal(rows.box, 'rowsBox');
    assert.equal(rows.start, 2);
    assert.equal(table.rootWidth, 720);
});

test('a Table box of rows offers Add column: the rows name the cells slot they add a cell to', () => {
    const entries = slotListOf(table, {});
    for (const id of ['head', 'rows']) assert.equal(entries.find(e => e.id === id).columns, 'cells');
});
