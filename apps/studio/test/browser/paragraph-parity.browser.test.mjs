// Paragraph on the canvas and in Play: Ellipsis with an expand control, and Copyable (the copy icon), each measured at every Size mode, within 0.5px.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { frameComponent, templateAlone, isolatedStage, measurePair, setProp } from './parity-helpers.mjs';

const STATES = [
    { name: 'ellipsis-expand', props: { ellipsis: true, expandable: true, copyable: false } },
    // Expandable is hidden while Ellipsis is off, so it is turned off first.
    { name: 'copyable', props: { expandable: false, ellipsis: false, copyable: true } },
];

// Play clips the bottom of the frame, so the frame gets room below the paragraph, as in tabs-parity.
async function frameWithRoom(page, id, room) {
    const frameId = await page.evaluate(id => {
        let n = window.midas.doc.get(id);
        while (n.parentId) n = window.midas.doc.get(n.parentId);
        return n.id;
    }, id);
    await page.evaluate(fid => window.midas.select([fid]), frameId);
    const h = await page.evaluate(fid => window.midas.doc.get(fid).h, frameId);
    await page.evaluate(v => window.midas.setProperty('h', v), h + room);
    await page.locator('[data-inspector-tab="prototype"]').click();
    await page.selectOption('[data-pt-overflow]', 'vertical');
    await settle(page, 4);
    await page.evaluate(id => window.midas.select([id]), id);
}

test('a created Paragraph with Ellipsis and Expand, and with Copyable, measures the same on the canvas and in Play at every Size, within 0.5px', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'antd-paragraph-parity.midas' }));

    const id = await templateAlone(page, 'antd-paragraph');

    await frameComponent(page, id);
    await frameWithRoom(page, id, 200);
    const master = await page.evaluate(id => window.midas.doc.get(window.midas.doc.get(id).sourceId), id);
    const sizeColl = master.behavior.variables.size;
    const modes = await page.evaluate(sizeColl => window.midas.doc.data.variables.collections.find(x => x.id === sizeColl).modes, sizeColl);

    const failures = [];
    for (const state of STATES) {
        for (const [name, value] of Object.entries(state.props)) await setProp(page, name, value);
        for (const mode of modes) {
            await page.locator('[data-inspector-tab="design"]').click();
            await page.selectOption(`select[data-var-mode="${sizeColl}"]`, mode.id);
            // The canvas measures the paragraph's face when it is requested, so the faces of this Size settle before it measures (as Icon Default does).
            await page.evaluate(() => document.fonts.ready);
            await page.evaluate(() => document.fonts.load('400 14px Inter', 'Aa'));
            await settle(page, 12);
            const label = `antd-paragraph ${state.name} ${mode.name}`;
            const pair = `pair-antd-paragraph-${state.name}-${mode.name.toLowerCase()}`;
            // The text's anti-aliasing is the rasterizer's residue (AGENTS.md: a label may carry 4%), as Badge and Icon Default allow.
            const m = await measurePair(page, browser, id, label, pair, { outline: false, matchBackdrop: true, pixelShare: 0.04 });
            failures.push(...m.failures);
        }
    }
    assert.deepEqual(errors, [], 'console errors while measuring');
    assert.deepEqual(failures, [], 'canvas and Play differ');
});
