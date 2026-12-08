// The row split of a Table in Play: every cell (header and body) has a 1px secondary bottom line, drawn by its own border.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { createFromPanel, isolatedStage } from './parity-helpers.mjs';

test('a Table draws a 1px row line under every cell in Play, header and body', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page } = await openImportedFile(browser, isolatedStage({ name: 'table-divider.midas' }));

    const id = await createFromPanel(page, 'antd-table');
    await settle(page, 4);
    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#play').click();
    await page.waitForSelector('.play-overlay .play-stage');
    await settle(page, 8);

    const lines = await page.evaluate(() => [...document.querySelectorAll('.play-overlay [role="cell"]')].map(c => {
        const s = getComputedStyle(c);
        return { header: c.hasAttribute('data-header'), width: s.borderBottomWidth, style: s.borderBottomStyle, colour: s.borderBottomColor };
    }));
    assert.ok(lines.length >= 6, 'the header and two body rows have cells');
    for (const line of lines) {
        assert.equal(line.width, '1px', `a cell (${line.header ? 'header' : 'body'}) has a 1px bottom line`);
        assert.equal(line.style, 'solid');
        assert.notEqual(line.colour, 'rgba(0, 0, 0, 0)', 'the line has a colour');
    }
    await page.locator('.play-overlay .antd-table').first().screenshot({ path: `${ARTIFACTS}/table-play-divider.png` });
});
