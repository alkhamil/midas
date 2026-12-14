// Accordion on the canvas and in Play: a created Accordion (three items, closed) measured at every Size mode, the items at the same Size, within 0.5px.
// Items start closed: the canvas hides the content (startHidden) and Play starts with it closed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { isolatedStage, measurePair, setProp, templateAlone } from './parity-helpers.mjs';

// Play clips the bottom of the frame at the accordion, so the frame gets room below it.
async function frameWithRoom(page, id, room) {
    const frameId = await page.evaluate(id => {
        let n = window.midas.doc.get(id);
        while (n.parentId) n = window.midas.doc.get(n.parentId);
        return n.id;
    }, id);
    await page.evaluate(fid => window.midas.select([fid]), frameId);
    const h = await page.evaluate(fid => window.midas.doc.get(fid).h, frameId);
    await page.evaluate(v => window.midas.setProperty('h', v), h + room);
    // The Scroll control is drawn only for a frame, so the frame's overflow is written directly (as the Drawer test does).
    await page.evaluate(fid => { const n = window.midas.doc.get(fid); n.prototype = { ...n.prototype, overflow: 'vertical' }; window.midas.doc.touch(n); }, frameId);
    await settle(page, 4);
    await page.evaluate(id => window.midas.select([id]), id);
}

const itemsOf = (page, id) => page.evaluate(id => window.midas.doc.descendants(id).filter(n => n.isInstance && window.midas.doc.get(n.sourceId)?.behavior?.templateId === 'antd-accordion-item').map(n => n.id), id);

test('a created Accordion measures the same on the canvas and in Play at every Size, closed, within 0.5px', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'antd-accordion-parity.midas' }));

    // The items are seeded from an Accordion Item master the file has: built alone (Generate Design System is the slow path).
    await templateAlone(page, 'antd-accordion-item', { name: 'Accordion Item' });
    const id = await templateAlone(page, 'antd-accordion', { name: 'Accordion' });
    await frameWithRoom(page, id, 200);
    const master = await page.evaluate(id => window.midas.doc.get(window.midas.doc.get(id).sourceId), id);
    const sizeColl = master.behavior.variables.size;
    const modes = await page.evaluate(sizeColl => window.midas.doc.data.variables.collections.find(x => x.id === sizeColl).modes, sizeColl);

    // Closed is the default on the canvas and in Play: the content is hidden, so an item is as high as its header in both.
    await page.evaluate(id => window.midas.select([id]), id);

    const failures = [];
    for (const mode of modes) {
        // The Accordion's Size reaches its items (the nested Size rule), so each item is measured at the same Size.
        await page.evaluate(id => window.midas.select([id]), id);
        await page.locator('[data-inspector-tab="design"]').click();
        await page.selectOption(`select[data-var-mode="${sizeColl}"]`, mode.id);
        await page.evaluate(() => document.fonts.ready);
        await settle(page, 6);
        const label = `antd-accordion ${mode.name}`;
        const pair = `pair-antd-accordion-${mode.name.toLowerCase()}`;
        // Actual size: a top-level frame is the window in Responsive, which stretched the accordion to 1400 x 900.
        const m = await measurePair(page, browser, id, label, pair, { outline: false, matchBackdrop: true, playMode: 'actual-size' });
        failures.push(...m.failures);
    }
    assert.deepEqual(errors, [], 'console errors while measuring');
    assert.deepEqual(failures, [], 'canvas and Play differ');
});
