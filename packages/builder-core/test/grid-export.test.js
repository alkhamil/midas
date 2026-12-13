import { test } from 'node:test';
import assert from 'node:assert/strict';
import { screenTree, makeContext } from '../src/library/screen.js';
import { tailwindClasses } from '../src/library/tailwind.js';

const frame = (id, parentId, extra = {}) => ({ id, name: id, type: 'frame', parentId, x: 0, y: 0, w: 1200, h: 100, ...extra });
const tree = (rootExtra, kids) => screenTree(makeContext({ nodes: [frame('root', null, { layout: 'grid', ...rootExtra }), ...kids.map((k, i) => frame('c' + i, 'root', k))], variables: { collections: [], items: [] } }), 'root').tree;

test('a grid frame is exported as a grid with equal columns and its own gutters', () => {
    const { style } = tree({ gap: 24, gapCross: 16 }, []);
    assert.equal(style.display, 'grid');
    assert.equal(style.gridTemplateColumns, 'repeat(12, minmax(0, 1fr))');
    assert.equal(style.columnGap, '24px');
    assert.equal(style.rowGap, '16px');
    assert.equal(style.flexDirection, undefined);
    assert.equal(tree({ gridCols: 4 }, []).style.gridTemplateColumns, 'repeat(4, minmax(0, 1fr))');
});

test('a grid child exports its span and no width; a whole row is col-span-full', () => {
    const kids = tree({}, [{ colSpan: 4 }, {}, { colSpan: 12 }]).children.map(c => c.style);
    assert.deepEqual(kids.map(s => s.gridColumn), ['span 4 / span 4', '1 / -1', '1 / -1']);
    for (const s of kids) assert.equal(s.width, undefined);
    assert.equal(tree({ gridCols: 4 }, [{ colSpan: 6 }]).children[0].style.gridColumn, '1 / -1');
});

test('the grid reaches the stylesheet as Tailwind names', () => {
    const root = tree({ gap: 24, gapCross: 16 }, [{ colSpan: 6 }, {}]);
    const classes = tailwindClasses(root.style);
    for (const c of ['mds:grid', 'mds:grid-cols-12', 'mds:gap-x-[24px]', 'mds:gap-y-[16px]']) assert.ok(classes.includes(c), c);
    assert.ok(tailwindClasses(root.children[0].style).includes('mds:col-span-6'));
    assert.ok(tailwindClasses(root.children[1].style).includes('mds:col-span-full'));
    assert.ok(tailwindClasses(tree({ gridCols: 4 }, []).style).includes('mds:grid-cols-4'));
});
