// A Slider in Play on a scaled stage (Fit width scales the frame up): a drag reaches max, and the thumb stays under the pointer the whole way.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { isolatedStage, setProp, templateAlone } from './parity-helpers.mjs';

test('Slider in Play: a drag reaches max and the thumb follows the pointer, on a scaled stage', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'slider-play.midas' }));
    const id = await templateAlone(page, 'antd-slider', { name: 'Slider' });
    await settle(page, 4);
    await page.evaluate(id => window.midas.select([id]), id);
    await setProp(page, 'value', 40);
    await page.evaluate(id => window.midas.transaction('Frame', () => {
        const doc = window.midas.doc, inst = doc.get(id);
        const frame = doc.add({ id: `slider-frame-${id}`, type: 'frame', name: 'Frame', parentId: null, x: 0, y: 0, w: 320, h: 120, fills: [], clip: true, component: false });
        inst.parentId = frame.id; inst.x = 40; inst.y = 50; doc.touch(inst);
    }), id);
    await settle(page, 6);
    await page.evaluate(id => window.midas.select([id]), id);
    await page.locator('#play').click();
    await page.waitForSelector('.play-overlay [data-slider]');
    await page.locator('.play-overlay [aria-label="View options"]').click();
    await page.locator('.play-overlay [data-mode="fit-width"]').click();
    await page.keyboard.press('Escape');
    await settle(page, 8);

    const geometry = () => page.evaluate(() => {
        const root = document.querySelector('.play-overlay [data-slider]'), parts = root.getAttribute('data-slider-parts').split(',');
        const r = root.getBoundingClientRect(), th = root.querySelector(`.${parts[3]}`).getBoundingClientRect();
        return { left: r.left, right: r.right, width: r.width, layout: root.offsetWidth, thumbLeft: th.left, thumbRight: th.right, thumbCentre: th.left + th.width / 2, y: r.top + r.height / 2, value: Number(root.getAttribute('data-slider-value')) };
    });
    const g0 = await geometry();
    assert.ok(g0.width / g0.layout > 1.2, `the stage is scaled up (${(g0.width / g0.layout).toFixed(2)})`);

    // Press the thumb and drag: the thumb's centre follows the pointer (within a pixel) while the pointer is over the rail.
    await page.mouse.move(g0.thumbCentre, g0.y);
    await page.mouse.down();
    for (const share of [0.25, 0.5, 0.75]) {
        const room = g0.width - (g0.thumbRight - g0.thumbLeft), x = g0.left + (g0.thumbRight - g0.thumbLeft) / 2 + room * share;
        await page.mouse.move(x, g0.y, { steps: 4 });
        await settle(page, 2);
        const g = await geometry();
        assert.ok(Math.abs(g.thumbCentre - x) <= 1.5, `at ${share}: the thumb is ${(g.thumbCentre - x).toFixed(2)}px from the pointer`);
    }
    // Past the right end: max, with the thumb against the rail's end.
    await page.mouse.move(g0.right + 60, g0.y, { steps: 4 });
    await settle(page, 2);
    const end = await geometry();
    assert.equal(end.value, 100, 'the drag reaches max');
    assert.ok(Math.abs(end.thumbRight - end.right) <= 1, `the thumb ends at the rail's end (${(end.thumbRight - end.right).toFixed(2)})`);
    // Past the left end: min.
    await page.mouse.move(g0.left - 60, g0.y, { steps: 4 });
    await settle(page, 2);
    const start = await geometry();
    assert.equal(start.value, 0, 'the drag reaches min');
    assert.ok(Math.abs(start.thumbLeft - start.left) <= 1, 'the thumb starts at the rail\'s start');
    await page.mouse.up();
    assert.deepEqual(errors, []);
});
