import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toDomTree } from '../src/prototype/dom-tree.js';

const frame = (id, parentId, extra = {}) => ({ id, name: id, type: 'frame', parentId, x: 0, y: 0, w: 1200, h: 400, ...extra });
const rect = (id, parentId, extra = {}) => ({ id, name: id, type: 'rect', parentId, x: 0, y: 0, w: 100, h: 50, ...extra });
const docOf = nodes => ({ pages: [{ id: 'p', name: 'Page', nodes }] });
const render = (parentExtra, kids) => toDomTree(docOf([frame('root', null, { layout: 'grid', ...parentExtra }), ...kids.map((k, i) => rect('c' + i, 'root', k))]), 'root', { responsive: false }).root;

test('a grid frame is a CSS grid of equal columns with the gaps and padding of the layout', () => {
    const { style } = render({ gap: 24, gapCross: 16, padding: 8 }, []);
    assert.equal(style.display, 'grid');
    assert.equal(style.gridTemplateColumns, 'repeat(12, minmax(0, 1fr))');
    assert.equal(style.columnGap, '24px');
    assert.equal(style.rowGap, '16px');
    assert.equal(style.padding, '8px 8px 8px 8px');
});

test('a four column grid says four columns', () => {
    assert.equal(render({ gridCols: 4 }, []).style.gridTemplateColumns, 'repeat(4, minmax(0, 1fr))');
});

test('a grid child spans its columns, a full row when it has no colSpan, and keeps no width of its own', () => {
    const root = render({}, [{ colSpan: 4 }, {}, { colSpan: 20 }]);
    assert.deepEqual(root.children.map(c => c.style.gridColumn), ['span 4', 'span 12', 'span 12']);
    for (const c of root.children) assert.equal(c.style.width, undefined);
    assert.equal(render({ gridCols: 4 }, [{ colSpan: 6 }]).children[0].style.gridColumn, 'span 4');
});

test('a grid child keeps a fixed height, and a fill height stretches the row', () => {
    const root = render({}, [{ layoutSizingV: 'fixed' }, { layoutSizingV: 'fill' }]);
    assert.equal(root.children[0].style.height, '50px');
    assert.equal(root.children[1].style.alignSelf, 'stretch');
});

test('a negative gap makes no negative margin in a grid', () => {
    const root = render({ gap: -8 }, [{}, {}]);
    assert.equal(root.style.columnGap, '0px');
    assert.equal(root.children[1].style.marginLeft, undefined);
});
