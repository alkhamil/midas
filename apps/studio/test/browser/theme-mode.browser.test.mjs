// The Mode row (Light | Dark) is every instance's own mode of the Semantic collection: Play draws the instance in it. A Nav Item is made fresh (Auto Fix aliases
// its cells to Semantic by role); the fixture Button's cells are theme-agnostic literals.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser } from './harness.mjs';
import { createFromPanel, isolatedStage } from './parity-helpers.mjs';

/** Opens Play on the instance at actual size, reads its background and text colours, and closes Play. */
async function playColours(page, id) {
    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#play').click();
    await page.waitForSelector('.play-overlay');
    await page.locator('.play-overlay [aria-label="View options"]').click();
    await page.locator('.play-overlay [data-mode="actual-size"]').click();
    await page.waitForTimeout(400);
    const colours = await page.locator(`.play-overlay [data-node-id="${id}"]`).evaluate(el => {
        const label = el.querySelector('.antd-nav-item-label') ?? el;
        return { bg: getComputedStyle(el).backgroundColor, fg: getComputedStyle(label).color };
    });
    await page.locator('[aria-label="Close (Esc)"]').click();
    await page.waitForSelector('.play-overlay', { state: 'detached' });
    return colours;
}

test('the Mode row sets the instance to Dark and Play draws its Dark colours', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage());
    const id = await createFromPanel(page, 'antd-nav-item');
    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#inspector-tab-behavior').click();
    const mode = page.locator('[data-bp="theme"]');
    const names = await mode.locator('option').allInnerTexts();
    assert.ok(names.includes('Light') && names.includes('Dark'), `the Semantic modes (${names})`);
    await mode.selectOption({ label: 'Light' });
    const light = await playColours(page, id);
    await mode.selectOption({ label: 'Dark' });
    const darkId = await page.evaluate(id => { const v = window.midas.doc.data.variables; const c = v.collections.find(c => c.name === 'Semantic'); return window.midas.doc.get(id).varModes?.[c.id] === c.modes.find(m => m.name === 'Dark').id; }, id);
    assert.equal(darkId, true, 'the instance holds its own Dark mode of the Semantic collection');
    const dark = await playColours(page, id);
    assert.notEqual(dark.fg, light.fg, `the text follows the mode (light ${light.fg}, dark ${dark.fg})`);
    mkdirSync(ARTIFACTS, { recursive: true });
    await page.locator('#inspector').screenshot({ path: `${ARTIFACTS}/theme-mode-behavior-panel.png` });
    assert.deepEqual(errors, [], 'console errors');
});
