// Table Size: a Size change on the Table reaches every row and every cell (a body row and a header row alike), through the nested Size rule.
// Checked in Play, where a cell's padding is the Size's own: xs gives 8px, xl gives 16px on the left.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { createFromPanel, isolatedStage } from './parity-helpers.mjs';

/** The Size select of the Table's Behavior panel, set to the mode named `mode`. */
async function setSize(page, mode) {
    await page.locator('select[data-bp-prop="size"]').first().selectOption({ label: mode });
    await settle(page, 6);
}

/** The left padding of every cell in Play, per row (header row first), within the Table `id` alone (Play draws other rows beside it). */
const cellPaddings = (page, id) => page.evaluate(id => [...document.querySelectorAll(`.play-overlay [data-node-id="${id}"] [role="row"]`)].map(r => [...r.querySelectorAll('[role="cell"]')].map(c => getComputedStyle(c).paddingLeft)), id);

test('a Size change on the Table reaches the header row, the body rows and their cells', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page } = await openImportedFile(browser, isolatedStage({ name: 'table-size.midas' }));

    const id = await createFromPanel(page, 'antd-table');
    await settle(page, 4);
    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#inspector-tab-behavior').click({ force: true });

    await page.locator('#play').click();
    await page.waitForSelector('.play-overlay .play-stage');
    await settle(page, 6);
    for (const [mode, px] of [['xl', '16px'], ['xs', '8px']]) {
        await page.locator('.play-overlay button[aria-label="Close (Esc)"]').click({ force: true });
        await settle(page, 4);
        await page.evaluate(id => window.midas.select([id]), id);
        await page.locator('#inspector-tab-behavior').click({ force: true });
        await setSize(page, mode);
        await page.locator('#play').click();
        await page.waitForSelector('.play-overlay .play-stage');
        await settle(page, 6);
        const paddings = await cellPaddings(page, id);
        assert.equal(paddings.length, 3, `${mode}: the header row and the two body rows are in Play`);
        for (const cells of paddings) for (const p of cells) assert.equal(p, px, `${mode}: every cell of every row takes the Size`);
    }
});
