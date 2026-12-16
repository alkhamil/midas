// Nav Item and Menu on the canvas and in Play: a created item measured at every Size mode and each state, and a created Menu (three items, the first active) at every Size, the same comparison as list-item
// (every canvas node is a Play element within 0.5px, and Play draws nothing the canvas does not). Writes one pair per Size and state.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { frameComponent, templateAlone, isolatedStage, measurePair, setProp } from './parity-helpers.mjs';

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
    await page.locator('[data-inspector-tab="prototype"]').click({ force: true });
    await page.selectOption('[data-pt-overflow]', 'vertical', { force: true });
    await settle(page, 4);
    await page.evaluate(id => window.midas.select([id]), id);
}

// Every state names all of its props: a set prop stays on for the next state.
const STATES = [
    { name: 'label', props: { hasIcon: false, active: false, disabled: false } },
    { name: 'icon', props: { hasIcon: true, active: false, disabled: false } },
    { name: 'active', props: { hasIcon: true, active: true, disabled: false } },
    { name: 'disabled', props: { hasIcon: true, active: false, disabled: true } },
];

async function measureTemplate(t, template, states) {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: `${template}.midas` }));
    if (template === 'antd-menu') await templateAlone(page, 'antd-nav-item', { name: 'antd-nav-item' });
    const id = await templateAlone(page, template, { name: template });
    await frameComponent(page, id);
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
        for (const state of states) {
            for (const [name, value] of Object.entries(state.props)) await setProp(page, name, value);
            const m = await measurePair(page, browser, id, `${template} ${mode.name} ${state.name}`, `pair-${template}-${mode.name.toLowerCase()}-${state.name}`, { outline: false, matchBackdrop: true, maskEdges: true });
            failures.push(...m.failures);
        }
    }
    assert.deepEqual(errors, [], 'console errors while measuring');
    assert.deepEqual(failures, [], 'canvas and Play differ');
}

test('a created Nav Item measures the same on the canvas and in Play at every Size and state, within 0.5px', t => measureTemplate(t, 'antd-nav-item', STATES));

test('a created Menu measures the same on the canvas and in Play at every Size, within 0.5px', t => measureTemplate(t, 'antd-menu', [{ name: 'default', props: {} }]));
