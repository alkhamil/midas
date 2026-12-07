// A hung request must not hold the studio: a save write that never answers is cut off, the import still lands, and a batch
// is acked unsaved and then saved by the retry. A render that never returns gives its batch no picture, and the next batch applies.
import test from 'node:test';
import assert from 'node:assert/strict';
import { API_URL, ensureDevServers, launchBrowser, openImportedFile } from './harness.mjs';
import { isolatedStage } from './parity-helpers.mjs';

// The MCP tools as an agent calls them: a write token, Streamable HTTP JSON-RPC.
async function tool(token, name, args) {
    const res = await fetch(`${API_URL}/mcp`, {
        method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }),
    });
    const { result } = await res.json();
    return { isError: !!result.isError, text: result.content[0].text, content: result.content };
}

// Polls an operation until `done(op)` holds: up to a minute, every half second.
async function poll(page, token, opId, done) {
    let op;
    for (let i = 0; i < 120; i++) {
        op = JSON.parse((await tool(token, 'get_operation', { operation_id: opId })).text).operation;
        if (done(op)) return op;
        await new Promise(r => setTimeout(r, 500));
    }
    return op;
}

async function writeToken(page) {
    return page.evaluate(async () => (await (await fetch('/api/tokens', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Save timeout browser test', scope: 'write' }) })).json()).token);
}

// The first request to the save-state key is held: its answer never comes. Later ones go through.
async function holdFirstSaveWrite(page) {
    let held = false;
    await page.route('**/api/kv/last', route => { if (held) return route.continue(); held = true; });
}

test('save timeout: a save write that hangs does not stop the import, and the overlay clears', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page } = await openImportedFile(browser, isolatedStage({ name: 'save-hang-import.midas' }), { beforeImport: holdFirstSaveWrite });
    assert.equal(await page.evaluate(() => !!document.getElementById('busy-overlay')), false, 'the busy overlay is gone');
});

test('save timeout: a batch whose save write hangs is acked unsaved, then saved by the retry', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page } = await openImportedFile(browser, isolatedStage({ name: 'save-hang-batch.midas' }));
    const fileId = new URL(page.url()).pathname.split('/').pop();
    const token = await writeToken(page);
    await holdFirstSaveWrite(page);
    const queued = await tool(token, 'apply_changes', { file_id: fileId, label: 'Save with a hung write', ops: [{ op: 'addLayer', id: 'hang-save-frame', kind: 'frame', name: 'Hang save frame', x: 0, y: 0, w: 120, h: 80 }] });
    assert.equal(queued.isError, false, queued.text);
    const opId = JSON.parse(queued.text).operation.id;
    const acked = await poll(page, token, opId, op => op.status !== 'pending');
    assert.equal(acked.status, 'applied', acked.reason ?? 'the batch is acked');
    assert.equal(acked.saved, false, 'the hung save is reported unsaved');
    const saved = await poll(page, token, opId, op => op.saved === true);
    assert.equal(saved.saved, true, 'the save retry marks the batch saved');
    assert.equal(await page.evaluate(() => !!window.midas.doc.get('hang-save-frame')), true, 'the batch is on the canvas');
});

test('save timeout: a render that never returns gives its batch no picture, and the next batch applies', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page } = await openImportedFile(browser, isolatedStage({ name: 'picture-hang.midas' }));
    const fileId = new URL(page.url()).pathname.split('/').pop();
    const token = await writeToken(page);
    // The first render of the picture frame never returns; any other render goes through.
    await page.evaluate(() => {
        const r = window.midas.renderer, real = r.exportCanvas.bind(r);
        let held = false;
        r.exportCanvas = (ids, scale) => { if (!held && ids.includes('hang-picture-frame')) { held = true; return new Promise(() => {}); } return real(ids, scale); };
    });
    const first = await tool(token, 'apply_changes', { file_id: fileId, label: 'Picture with a hung render', ops: [{ op: 'addLayer', id: 'hang-picture-frame', kind: 'frame', name: 'Hang picture frame', x: 0, y: 0, w: 120, h: 80 }] });
    const firstOp = JSON.parse(first.text).operation.id;
    const acked = await poll(page, token, firstOp, op => op.status !== 'pending');
    assert.equal(acked.status, 'applied', acked.reason ?? 'the batch is acked despite the hung render');
    assert.equal(acked.images, 0, 'no picture: the render was given up');
    const second = await tool(token, 'apply_changes', { file_id: fileId, label: 'Next batch', ops: [{ op: 'addLayer', id: 'next-picture-frame', kind: 'frame', name: 'Next picture frame', x: 200, y: 0, w: 120, h: 80 }] });
    const secondOp = JSON.parse(second.text).operation.id;
    const next = await poll(page, token, secondOp, op => op.status !== 'pending');
    assert.equal(next.status, 'applied', next.reason ?? 'the next batch applies');
    assert.equal(next.images, 1, 'the next batch gets its picture');
    assert.equal(await page.evaluate(() => !!window.midas.doc.get('next-picture-frame')), true, 'the next batch is on the canvas');
});
