// Sorting a Table (Play): the Sortable switch on the Table reaches the header cells through the header row (propagate), each header cell shows a sort indicator
// (a press on its sort box), and a click cycles one column none, asc, desc. The rows are reordered by the text of that column; only one column is sorted.
// A small element-like tree stands in for the DOM (the attribute selectors the press uses).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { pressAttrsOf } from '../src/behavior-engine/display.js';
import { generateComponent, componentNameOf } from '../src/behavior-engine/codegen.js';
import { applySort, compareCells } from '../src/prototype/press.js';
import { modelFor } from './helpers/box-template.js';

const table = TEMPLATES.get('antd-table');
const cell = TEMPLATES.get('antd-table-cell');
const row = TEMPLATES.get('antd-table-row');

test('Sortable is a Table switch that reaches the header row, and the header row copies it to its cells', () => {
    assert.deepEqual(validateTemplateSchema(table), []);
    assert.deepEqual(validateTemplateSchema(row), []);
    assert.deepEqual(validateTemplateSchema(cell), []);
    assert.equal(table.props.sortable.type, 'boolean');
    assert.deepEqual(table.slots.find(s => s.id === 'head').propagate, { sortable: 'sortable' });
    assert.deepEqual(row.slots.find(s => s.id === 'cells').propagate, { header: 'header', sortable: 'sortable' });
});

test('a Table Cell shows its sort indicator while Sortable is on, and a click on the indicator box sorts', () => {
    const box = cell.anatomy.find(s => s.id === 'sortBox');
    assert.deepEqual(box.shownWhen, { prop: 'sortable', is: true });
    assert.deepEqual(cell.icons.filter(i => i.show === 'sortable').map(i => i.slot), ['sortUp', 'sortDown']);
    assert.deepEqual(pressAttrsOf(cell, 'sortBox'), { 'data-press': 'sort' });
    assert.deepEqual(cell.press.find(p => p.sort).sort, { asc: 'sortUp', desc: 'sortDown' });
});

test('the stylesheet lights the caret of the sort direction and dims the other, in Play only', () => {
    const model = modelFor(cell);
    const css = generateComponent(cell, model.binding, model.variables, componentNameOf(cell), model.frame, id => model.created.filter(n => n.parentId === id)).files[`${componentNameOf(cell)}.css`];
    assert.match(css, /\.antd-table-cell-sortUp, \.antd-table-cell-sortDown \{\s*opacity: 0\.35;/);
    assert.match(css, /\.antd-table-cell\[data-sort="asc"\] \.antd-table-cell-sortUp, \.antd-table-cell\[data-sort="desc"\] \.antd-table-cell-sortDown \{\s*opacity: 1;/);
    assert.doesNotMatch(css, /rotate\(180deg\)/);
});

test('Table Cell padding follows antd: small 8/8 for xs and sm, middle 12/8 for md, default 16/16 for lg and xl', () => {
    assert.deepEqual(cell.tokenRoles.cellPaddingY, { xs: 'space-8', sm: 'space-8', md: 'space-12', lg: 'space-16', xl: 'space-16', default: 'space-12' });
    assert.deepEqual(cell.tokenRoles.cellPaddingX, { xs: 'space-8', sm: 'space-8', md: 'space-8', lg: 'space-16', xl: 'space-16', default: 'space-8' });
    assert.equal(cell.display.root.paddingX, 'cellPaddingX');
    assert.equal(cell.display.root.paddingY, 'cellPaddingY');
});

// A tiny element tree: enough of the DOM for applySort (attribute selectors, closest, querySelectorAll, appendChild).
function el(role, attrs = {}, children = []) {
    const node = { attrs: { ...(role ? { role } : {}), ...attrs }, children: [], parentElement: null, textContent: '' };
    node.getAttribute = n => (n in node.attrs ? node.attrs[n] : null);
    node.setAttribute = (n, v) => { node.attrs[n] = v; };
    node.removeAttribute = n => { delete node.attrs[n]; };
    node.hasAttribute = n => n in node.attrs;
    node.appendChild = c => { c.parentElement?.children.splice(c.parentElement.children.indexOf(c), 1); c.parentElement = node; node.children.push(c); return c; };
    for (const c of children) node.appendChild(c);
    node.descendants = () => node.children.flatMap(c => [c, ...c.descendants()]);
    node.matches = sel => { const m = /^\[([\w-]+)(?:="([^"]*)")?\]$/.exec(sel); return m !== null && node.hasAttribute(m[1]) && (m[2] === undefined || node.getAttribute(m[1]) === m[2]); };
    // A compound selector like [role="cell"][data-header]: every part must match.
    const parts = sel => [...sel.matchAll(/\[[^\]]+\]/g)].map(p => p[0]);
    const matchesAll = (n, sel) => parts(sel).every(p => n.matches(p));
    node.querySelectorAll = sel => node.descendants().filter(n => matchesAll(n, sel));
    node.querySelector = sel => node.querySelectorAll(sel)[0] ?? null;
    node.closest = sel => { for (let n = node; n; n = n.parentElement) if (matchesAll(n, sel)) return n; return null; };
    return node;
}
const cellOf = (text, extra = {}) => { const c = el('cell', extra); c.textContent = text; return c; };
/** A Table: a header row (two header cells) and body rows; the rows keep their canvas order. */
function tableOf(bodyRows, headers = ['Name', 'Qty']) {
    const headRow = el('row', {}, headers.map(h => cellOf(h, { 'data-header': '' })));
    const rowsBox = el(null, {}, bodyRows.map(cells => el('row', {}, cells.map(t => cellOf(t)))));
    return el('table', {}, [el(null, {}, [headRow]), rowsBox]);
}
const bodyTexts = t => t.querySelectorAll('[role="row"]').filter(r => !r.querySelector('[data-header]')).map(r => r.querySelectorAll('[role="cell"]').map(c => c.textContent).join(','));
const headerCell = (t, i) => t.querySelectorAll('[role="cell"][data-header]')[i];

test('a click cycles a column none, ascending, descending, and then back to the canvas order', () => {
    const t = tableOf([['pear', '3'], ['apple', '10'], ['mango', '9']]);
    const name = headerCell(t, 0);
    applySort(name);
    assert.equal(name.getAttribute('data-sort'), 'asc');
    assert.deepEqual(bodyTexts(t), ['apple,10', 'mango,9', 'pear,3']);
    applySort(name);
    assert.equal(name.getAttribute('data-sort'), 'desc');
    assert.deepEqual(bodyTexts(t), ['pear,3', 'mango,9', 'apple,10']);
    applySort(name);
    assert.equal(name.hasAttribute('data-sort'), false);
    assert.deepEqual(bodyTexts(t), ['pear,3', 'apple,10', 'mango,9'], 'back to the order the canvas has');
});

test('numbers sort as numbers, and only one column is sorted at a time', () => {
    const t = tableOf([['pear', '3'], ['apple', '10'], ['mango', '9']]);
    applySort(headerCell(t, 1));
    assert.deepEqual(bodyTexts(t), ['pear,3', 'mango,9', 'apple,10'], '3, 9, 10 as numbers, not as text');
    applySort(headerCell(t, 0));
    assert.equal(headerCell(t, 1).hasAttribute('data-sort'), false, 'the Qty column lost its state');
    assert.equal(headerCell(t, 0).getAttribute('data-sort'), 'asc');
});

test('compareCells: an empty cell sorts last, and numeric text compares naturally', () => {
    assert.ok(compareCells('', 'a') > 0);
    assert.ok(compareCells('item 2', 'item 10') < 0);
    assert.ok(compareCells('9', '10') < 0);
});
