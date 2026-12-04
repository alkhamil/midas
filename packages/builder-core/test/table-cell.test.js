// A Table Cell is a text cell: Size sets its text style, and Header swaps its fill and text to the header's, in Play and in the export.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { generateComponent, componentNameOf } from '../src/behavior-engine/codegen.js';
import { modelFor } from './helpers/box-template.js';

const cell = TEMPLATES.get('antd-table-cell');

test('a Table Cell is a valid text template, with a Header prop that swaps the fill and the strong text', () => {
    assert.deepEqual(validateTemplateSchema(cell), []);
    assert.deepEqual(cell.persistentStates.header, { prop: 'header', tokens: { bg: 'bg-header', labelTypography: 'strongTypography' }, marker: true });
    assert.equal(cell.statePseudo.header, '[data-header]');
});

test('the export draws the header fill and strong text only under the header marker', () => {
    const model = modelFor(cell);
    const css = generateComponent(cell, model.binding, model.variables, componentNameOf(cell), model.frame, id => model.created.filter(n => n.parentId === id)).files[`${componentNameOf(cell)}.css`];
    assert.match(css, /--antd-table-cell-bg-header: /);
    assert.match(css, /\[data-header\] \{\n {2}--antd-table-cell-bg: #[0-9a-f]{6,8};\n {2}--antd-table-cell-label-typography-font-weight: 600;/, 'header swaps the fill and the text to strong');
});
