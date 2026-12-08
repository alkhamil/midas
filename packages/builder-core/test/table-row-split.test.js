// The row split of a Table Cell: a 1px secondary line under every cell (the header's too), drawn by the cell's own bottom border in Play and the export.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent, componentNameOf } from '../src/behavior-engine/codegen.js';
import { modelFor } from './helpers/box-template.js';

test('the Table Cell maps a bottom colour and a bottom width, and the stylesheet writes both', () => {
    const cell = TEMPLATES.get('antd-table-cell');
    assert.equal(cell.display.root.strokeBottom, 'borderRow');
    assert.equal(cell.display.root.bottomBorder, 'borderWidthRow');
    const model = modelFor(cell);
    const css = generateComponent(cell, model.binding, model.variables, componentNameOf(cell), model.frame, id => model.created.filter(n => n.parentId === id)).files[`${componentNameOf(cell)}.css`];
    assert.match(css, /border-bottom-color: var\(--antd-table-cell-border-row\);/);
    assert.match(css, /border-bottom-width: var\(--antd-table-cell-border-width-row\);/);
    assert.match(css, /--antd-table-cell-border-width-row: 1px;/);
});
