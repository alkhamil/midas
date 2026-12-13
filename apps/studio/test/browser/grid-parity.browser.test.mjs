// Grid frames on the canvas and in Play, in Chrome at DPR 1: 12 and 4 columns with mixed spans, a row that wraps, a hugging height, and the
// counter alignment of a child shorter than its row. The canvas lays the frame out (equal columns, the span owns the width); Play draws the same
// frame as CSS grid. Every layer's box must agree within 0.5px. The root is the stage, which Play stretches to the window, so only the boxes
// inside it are compared. Boxes go to .artifacts/grid-parity.json, the pair shots to .artifacts/grid-parity-{canvas,play}.png.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { ARTIFACTS, ensureDevServers, openImportedFile, shotNode } from './harness.mjs';
import { TOLERANCE_PX, canvasTree, compare, isolatedStage, playTree } from './parity-helpers.mjs';

const STAGE = 'strict-stage';
const kid = (id, parentId, w, h, extra = {}) => ({ id, name: id, type: 'frame', parentId, x: 0, y: 0, w, h, fills: [{ type: 'solid', color: '#c7d2fe', opacity: 1, visible: true }], stroke: '#4338ca', strokeWidth: 1, radius: 0, opacity: 1, visible: true, locked: false, clip: false, version: 0, layoutSizingH: 'fixed', layoutSizingV: 'fixed', ...extra });
const grid = (id, x, y, w, extra) => kid(id, STAGE, w, 100, { x, y, layout: 'grid', layoutSizingH: 'fixed', layoutSizingV: 'hug', gap: 24, gapCross: 16, padding: 20, ...extra });

// [id, span (undefined = whole row), height]
const SPECS = {
    twelve: { at: [20, 20, 900], extra: {}, kids: [['a', 4, 60], ['b', 8, 40], ['c', 6, 50], ['d', 6, 50], ['e', undefined, 40], ['f', 3, 30], ['g', 3, 30], ['h', 3, 30], ['i', 3, 30]] },
    four: { at: [20, 340, 400], extra: { gridCols: 4, gap: 16 }, kids: [['a', 2, 50], ['b', 2, 70], ['c', 1, 40], ['d', 3, 40], ['e', undefined, 30], ['f', 6, 30]] },
    centred: { at: [500, 340, 600], extra: { counterAlign: 'center', gap: 12, gapCross: 12 }, kids: [['a', 6, 80], ['b', 6, 30], ['c', 12, 40]] },
};

function gridFile() {
    const file = isolatedStage({ name: 'grid-parity.midas' });
    const data = JSON.parse(readFileSync(file, 'utf8'));
    const page = data.pages.find(p => p.id === data.pageId);
    const stage = page.nodes.find(n => n.id === STAGE);
    Object.assign(stage, { w: 1300, h: 700 });
    for (const [name, { at, extra, kids }] of Object.entries(SPECS)) {
        page.nodes.push(grid(name, at[0], at[1], at[2], extra));
        for (const [id, span, h] of kids) page.nodes.push(kid(`${name}-${id}`, name, 100, h, span === undefined ? {} : { colSpan: span }));
    }
    writeFileSync(file, JSON.stringify(data));
    return file;
}

test('Grid: canvas and Play agree for 12 and 4 columns, wrapped rows, hug height and alignment', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await chromium.launch({ channel: 'chrome' });
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, gridFile(), { dpr: 1 });
    await page.evaluate(() => window.midas.select([]));
    await shotNode(page, STAGE, 'grid-parity-canvas', 0, 1);
    const canvas = await canvasTree(page, STAGE);
    const box = id => canvas.find(n => n.id === id).box;
    // The canvas itself: 12 columns of (860 - 11 x 24) / 12, a 4 span is four columns and three gutters; 4 columns of (360 - 3 x 16) / 4.
    const colW = (860 - 11 * 24) / 12;
    assert.ok(Math.abs(box('twelve-a').w - (4 * colW + 3 * 24)) < 0.01, `twelve-a width ${box('twelve-a').w}`);
    assert.ok(Math.abs(box('twelve-e').w - 860) < 0.01, 'a child with no span is a whole row');
    assert.ok(Math.abs(box('twelve-b').x - box('twelve-a').x - (box('twelve-a').w + 24)) < 0.01, 'the next span starts after the gutter');
    assert.ok(box('twelve-c').y > box('twelve-a').y + 60, 'a span that does not fit starts a new row');
    assert.ok(Math.abs(box('four-b').w - (2 * ((360 - 48) / 4) + 16)) < 0.01, 'a 4 column span');
    assert.ok(Math.abs(box('four-f').w - 360) < 0.01, 'a span over the column count is a whole row');
    assert.ok(box('twelve').h > 200, 'the grid hugs its rows');
    assert.ok(Math.abs(box('centred-b').y - box('centred-a').y - (80 - 30) / 2) < 0.01, 'a shorter child is centred in its row');

    const play = await playTree(page, STAGE, 'grid-parity', { width: 1300, height: 700 }, '#ffffff', 0);
    assert.ok(play, 'Play draws the stage');
    const { rows } = compare(canvas, play);
    writeFileSync(resolve(ARTIFACTS, 'grid-parity.json'), JSON.stringify(rows, null, 1));
    const failures = rows.slice(1).flatMap(r => (r.missing ? [`${r.name} is on the canvas but not in Play`] : r.delta > TOLERANCE_PX ? [`${r.id} differs by ${r.delta}px (canvas ${JSON.stringify(r.canvas)}, Play ${JSON.stringify(r.play)})`] : []));
    assert.deepEqual(failures, []);
    assert.deepEqual(errors, [], 'no console errors');
});
