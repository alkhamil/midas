// Pagination: the page numbers are a count-driven box of Pagination Items (one per page, numbered by position, the current one is `page`); the
// Selection item is a layer only while Show rows per page is on; the arrows are on every instance. The box's items are the studio's sync, not the generator.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { generateComponent, componentNameOf } from '../src/behavior-engine/codegen.js';
import { modelFor, instanceFor } from './helpers/box-template.js';

const pagination = TEMPLATES.get('antd-pagination');
const item = TEMPLATES.get('antd-pagination-item');
const model = modelFor(pagination);
const slotsOf = props => instanceFor(model, props).slice(1).map(n => n.behavior?.slot ?? n.name);

test('Pagination is registered, valid, and takes Size from the variable collection, the rest from literals', () => {
    assert.ok(pagination, 'Pagination is in the registry');
    assert.deepEqual(validateTemplateSchema(pagination, { templateIds: new Set(TEMPLATES.keys()) }), []);
    assert.equal(pagination.props.size.source, 'variable');
    assert.equal(pagination.props.pageCount.type, 'number');
    assert.equal(pagination.props.page.type, 'number');
    assert.equal(pagination.props.showRowsPerPage.type, 'boolean');
});

test('the page numbers are a box of Pagination Items: counted by pageCount, windowed by page, no Plus row', () => {
    const pages = pagination.slots.find(s => s.id === 'pages');
    assert.equal(pages.box, 'pagesBox');
    assert.deepEqual(pages.accepts, ['antd-pagination-item']);
    assert.equal(pages.count, 'pageCount');
    assert.equal(pages.current, 'active');
    assert.deepEqual(pages.window, { page: 'page' });
    assert.equal(pages.seed[0].template, 'antd-pagination-item');
});

test('a Pagination Item is a label (a page number or an ellipsis), active while it is the current page, and disabled as an ellipsis', () => {
    assert.equal(item.props.disabled.type, 'boolean');
    assert.equal(item.props.active.type, 'boolean');
    assert.deepEqual(validateTemplateSchema(item, { templateIds: new Set(TEMPLATES.keys()) }), []);
});

test('Show rows per page is a layer switch: the Selection item is in the instance while on, and not at all while off', () => {
    const on = slotsOf({ showRowsPerPage: true });
    assert.ok(on.includes('selection') && on.includes('selectValue') && on.includes('rowsText') && on.includes('selectIcon'));
    const off = slotsOf({ showRowsPerPage: false });
    for (const id of ['selection', 'select', 'selectValue', 'selectIcon', 'rowsText']) assert.ok(!off.includes(id), `${id} is not a layer while off`);
});

test('the four arrows are on every instance', () => {
    const names = slotsOf({});
    for (const id of ['first', 'prev', 'next', 'last']) assert.ok(names.includes(id), id);
});

test('the export draws the rows text and the arrows', () => {
    const files = generateComponent(pagination, model.binding, model.variables, componentNameOf(pagination), model.frame, () => []).files;
    const tsx = Object.entries(files).find(([name]) => /.(tsx|jsx)$/.test(name))[1];
    assert.match(tsx, /antd-pagination-rowsText/);
    assert.match(tsx, /antd-pagination-first/);
});

test('each arrow takes a hover fill; the page numbers hover themselves (they are Pagination Items)', () => {
    const hovered = pagination.press.map(p => p.slot);
    for (const id of ['btnFirst', 'btnPrev', 'btnNext', 'btnLast']) assert.ok(hovered.includes(id), id);
    assert.equal(pagination.press.every(p => p.hoverFill === 'page-hover'), true);
});
