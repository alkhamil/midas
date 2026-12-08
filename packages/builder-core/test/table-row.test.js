// A Table Row holds Table Cells only, starts with three, fills its row, and copies its Header prop to every cell.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';

const row = TEMPLATES.get('antd-table-row');

test('a Table Row is a valid template: a cells box of Table Cells, at least one and three to start, filling the row', () => {
    assert.deepEqual(validateTemplateSchema(row), []);
    const slot = row.slots.find(s => s.id === 'cells');
    assert.deepEqual(slot.accepts, ['antd-table-cell']);
    assert.equal(slot.onlyAccepts, true);
    assert.equal(slot.min, 1);
    assert.equal(slot.start, 3);
    assert.equal(slot.box, 'cellsBox');
    assert.equal(slot.fill, true);
});

test('the Header and Sortable props are copied to every cell of the row', () => {
    const slot = row.slots.find(s => s.id === 'cells');
    assert.deepEqual(slot.propagate, { header: 'header', sortable: 'sortable' });
    assert.equal(row.props.header.type, 'boolean');
});
