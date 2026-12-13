// List Item on the canvas and in Play: a created item measured at every Size mode and each state, the same comparison as spin-empty-search
// (every canvas node is a Play element within 0.5px, and Play draws nothing the canvas does not). Writes one pair per Size and state.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { isolatedStage, measurePair, setProp, templateAlone } from './parity-helpers.mjs';

// Play clips the bottom of the frame at the item (the last thing in it), so the frame gets room below it, as Statistic and Search Field do.
async function frameWithRoom(page, id, room) {
    const frameId = await page.evaluate(id => {
        let n = window.midas.doc.get(id);
        while (n.parentId) n = window.midas.doc.get(n.parentId);
        return n.id;
    }, id);
    await page.evaluate(fid => window.midas.select([fid]), frameId);
    const h = await page.evaluate(fid => window.midas.doc.get(fid).h, frameId);
    await page.evaluate(v => window.midas.setProperty('h', v), h + room);
    // The Scroll behavior control is only drawn for a frame, not an instance: the frame's overflow is written directly.
    await page.evaluate(fid => { const n = window.midas.doc.get(fid); n.prototype = { ...n.prototype, overflow: 'vertical' }; window.midas.doc.touch(n); }, frameId);
    await settle(page, 4);
    await page.evaluate(id => window.midas.select([id]), id);
}

// Every state names all of its props: a set prop stays on for the next state.
const STATES = [
    { name: 'title', props: { description: '', hasLeading: false, hasTrailing: false, selected: false, disabled: false } },
    { name: 'description', props: { description: 'Admin', hasLeading: false, hasTrailing: false, selected: false, disabled: false } },
    { name: 'icons', props: { description: 'Admin', hasLeading: true, hasTrailing: true, selected: false, disabled: false } },
    { name: 'selected', props: { description: 'Admin', hasLeading: true, hasTrailing: true, selected: true, disabled: false } },
    { name: 'disabled', props: { description: 'Admin', hasLeading: true, hasTrailing: true, selected: false, disabled: true } },
];

test('a created List Item measures the same on the canvas and in Play at every Size and state, within 0.5px', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'antd-list-item.midas' }));

    const id = await templateAlone(page, 'antd-list-item', { name: 'List Item' });
    await frameWithRoom(page, id, 200);
    const master = await page.evaluate(id => window.midas.doc.get(window.midas.doc.get(id).sourceId), id);
    const sizeColl = master.behavior.variables.size;
    const modes = await page.evaluate(sizeColl => window.midas.doc.data.variables.collections.find(x => x.id === sizeColl).modes, sizeColl);

    const failures = [];
    for (const mode of modes) {
        await page.locator('[data-inspector-tab="design"]').click();
        await page.selectOption(`select[data-var-mode="${sizeColl}"]`, mode.id);
        await page.evaluate(() => document.fonts.ready);
        await settle(page, 6);
        for (const state of STATES) {
            for (const [name, value] of Object.entries(state.props)) await setProp(page, name, value);
            const label = `antd-list-item ${mode.name} ${state.name}`;
            const pair = `pair-antd-list-item-${mode.name.toLowerCase()}-${state.name}`;
            // Actual size: a top-level frame is the window in Responsive, which stretched the instance (see the Dialog test).
            const m = await measurePair(page, browser, id, label, pair, { outline: false, matchBackdrop: true, playMode: 'actual-size' });
            failures.push(...m.failures);
        }
    }
    assert.deepEqual(errors, [], 'console errors while measuring');
    assert.deepEqual(failures, [], 'canvas and Play differ');
});
