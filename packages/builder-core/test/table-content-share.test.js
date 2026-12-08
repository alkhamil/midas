// A Table Row's cells box is a content-share box: each cell takes its content width, and the free width is split equally between the cells (antd's
// auto columns). Play and the export read the same flex rule (flowSizing), so the test pins that rule and the template's flag.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { flowSizing } from '../src/behavior-engine/layout.js';

test('the Table Row cells box is a content-share box', () => {
    const box = TEMPLATES.get('antd-table-row').anatomy.find(s => s.id === 'cellsBox');
    assert.equal(box.contentShare, true);
});

test('a fill child of a content-share box takes its content basis and grows into the free space equally', () => {
    const cell = { layoutSizingH: 'fill', layoutSizingV: 'hug' };
    assert.equal(flowSizing(cell, { layout: 'horizontal', layoutSizingH: 'fill', contentShare: true }).flex, '1 1 auto');
    assert.equal(flowSizing(cell, { layout: 'horizontal', layoutSizingH: 'fill' }).flex, '1 1 0', 'a box without the flag keeps equal shares');
});
