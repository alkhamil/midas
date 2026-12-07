// A batch's ack is sent again when it fails: the first ack answers 500 (or never answers), and the batch still ends applied,
// once, with its result. The repeat must not apply the batch a second time.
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

// Polls an operation until it is no longer pending: up to a minute, every half second.
async function settled(token, opId) {
    let op;
    for (let i = 0; i < 120; i++) {
        op = JSON.parse((await tool(token, 'get_operation', { operation_id: opId })).text).operation;
        if (op.status !== 'pending') return op;
        await new Promise(r => setTimeout(r, 500));
    }
    return op;
}

// The first ack of the page is answered with `how` ('500' or 'hang'); later acks go through.
async function failFirstAck(page, how) {
    let first = true;
    await page.route('**/api/file-ops/*/ack', route => {
        if (!first) return route.continue();
        first = false;
        if (how === 'hang') return; // never answered
        return route.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"boom","message":"The server failed"}' });
    });
}

async function ackCase(t, how, name) {
    const stop = await ensureDevServers();
    t.after(stop);
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page } = await openImportedFile(browser, isolatedStage({ name }));
    const fileId = new URL(page.url()).pathname.split('/').pop();
    const token = await page.evaluate(async () => (await (await fetch('/api/tokens', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Ack retry browser test', scope: 'write' }) })).json()).token);
    await failFirstAck(page, how);
    const undoBefore = await page.evaluate(() => window.midas.history.undoStack.length);
    const queued = await tool(token, 'apply_changes', { file_id: fileId, label: 'Ack retry', ops: [{ op: 'addLayer', id: 'ack-retry-frame', kind: 'frame', name: 'Ack retry frame', x: 0, y: 0, w: 120, h: 80 }] });
    assert.equal(queued.isError, false, queued.text);
    const op = await settled(token, JSON.parse(queued.text).operation.id);
    assert.equal(op.status, 'applied', op.reason ?? 'the batch is acked despite the failed ack');
    assert.equal(await page.evaluate(() => window.midas.doc.data.pages.flatMap(p => p.nodes).filter(n => n.id === 'ack-retry-frame').length), 1, 'the layer is on the canvas once');
    assert.equal(await page.evaluate(() => window.midas.history.undoStack.length) - undoBefore, 1, 'the batch is one undo step: it was applied once');
}

test('ack retry: the first ack answers 500, and the batch still ends applied once', async t => {
    await ackCase(t, '500', 'ack-500.midas');
});

test('ack retry: the first ack never answers, and the batch still ends applied once', async t => {
    await ackCase(t, 'hang', 'ack-hang.midas');
});
