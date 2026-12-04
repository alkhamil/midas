// Agent changes in the studio: a batch that an agent queues through the MCP tool apply live in the open tab, as one undo step.
// A batch that fails a check changes nothing (the document and the undo history are as they were) and is reported rejected.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { API_URL, ARTIFACTS, ensureDevServers, launchBrowser, openImportedFile, settle } from './harness.mjs';
import { createFromPanel, isolatedStage } from './parity-helpers.mjs';

// A value as text: object keys sorted, a key holding undefined left out (the same data as a missing key). An undo restores the same data, not necessarily in the order it was written.
const canon = v => Array.isArray(v) ? `[${v.map(canon).join(',')}]` : v && typeof v === 'object' ? `{${Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => `${JSON.stringify(k)}:${canon(v[k])}`).join(',')}}` : JSON.stringify(v);

// The first difference between two page lists, as a readable line (page, layer, field), for a failing assertion.
function firstDifference(a, b) {
    for (const [i, page] of a.entries()) {
        const other = b[i];
        if (!other || other.id !== page.id) return `page ${page.name} is missing or moved`;
        if (canon(page) === canon(other)) continue;
        for (const k of new Set([...Object.keys(page), ...Object.keys(other)])) if (k !== 'nodes' && canon(page[k]) !== canon(other[k])) return `${page.name}: page field ${k}: ${canon(other[k]).slice(0, 200)} -> ${canon(page[k]).slice(0, 200)}`;
        const mine = new Map(other.nodes.map(n => [n.id, n]));
        for (const n of page.nodes) {
            const m = mine.get(n.id);
            if (!m) return `${page.name}: layer ${n.name} (${n.id}) is new`;
            for (const k of new Set([...Object.keys(n), ...Object.keys(m)])) if (canon(n[k]) !== canon(m[k])) return `${page.name}: ${n.name} (${n.id}) field ${k}: ${canon(m[k]).slice(0, 160)} -> ${canon(n[k]).slice(0, 160)}`;
        }
        return `${page.name}: ${page.nodes.length} layers before, ${other.nodes.length} now`;
    }
    return 'the page lists differ in length';
}

// The MCP tools as an agent calls them: a write token, Streamable HTTP JSON-RPC.
async function tool(token, name, args) {
    const res = await fetch(`${API_URL}/mcp`, {
        method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }),
    });
    const { result } = await res.json();
    return { isError: !!result.isError, text: result.content[0].text };
}

test('agent batch: applies live as one undo step, and a rejected batch leaves the file and its history as they were', async t => {
    const stop = await ensureDevServers();
    t.after(stop);
    mkdirSync(ARTIFACTS, { recursive: true });
    const browser = await launchBrowser();
    t.after(() => browser.close());
    const { page, errors } = await openImportedFile(browser, isolatedStage({ name: 'agent-ops.midas' }));
    // Generate the components; the batch works on the page that is open, so the Design System page is open for it.
    const tagId = await createFromPanel(page, 'antd-tag');
    await page.evaluate(() => window.midas.select([]));
    await settle(page, 4);
    const { tagMaster, listMaster, itemMaster, colorVar, types } = await page.evaluate(() => {
        const nodes = window.midas.doc.data.pages.flatMap(p => p.nodes);
        const masterOf = templateId => nodes.find(n => n.component && n.behavior?.templateId === templateId)?.id;
        return { tagMaster: masterOf('antd-tag'), listMaster: masterOf('list'), itemMaster: masterOf('antd-list-item'), colorVar: window.midas.doc.data.variables?.items?.find(i => i.type === 'color')?.id, types: [...new Set((window.midas.doc.data.variables?.items ?? []).map(i => i.type))] };
    });
    assert.ok(tagId && tagMaster && listMaster && itemMaster && colorVar, `masters: tag ${!!tagMaster}, list ${!!listMaster}, item ${!!itemMaster}; colour variable ${colorVar}; variable types ${types.join(', ')}`);
    // The rows of the List the batch put in the stage (an insertInstance id is the Studio's, so the List is found by its master).
    const listRows = () => page.evaluate(([stageId, listId, itemId]) => {
        const doc = window.midas.doc;
        const list = doc.descendants(stageId).find(n => n.isInstance && n.sourceId === listId);
        return doc.descendants(list.id).filter(n => n.isInstance && n.sourceId === itemId).length;
    }, ['agent-stage', listMaster, itemMaster]);

    const fileId = new URL(page.url()).pathname.split('/').pop();
    const token = await page.evaluate(async () => {
        const res = await fetch('/api/tokens', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Agent ops browser test', scope: 'write' }) });
        return (await res.json()).token;
    });

    // The document that a rejected batch must leave as it is: the layers of every page, and how many steps the undo history holds.
    const state = () => page.evaluate(() => ({
        pages: window.midas.doc.data.pages.map(p => ({ ...p, nodes: [...p.nodes].sort((x, y) => x.id.localeCompare(y.id)) })),
        undo: window.midas.history.undoStack.length,
    }));
    const operation = async opId => JSON.parse((await tool(token, 'get_operation', { operation_id: opId })).text).operation;
    const waitFor = async (opId, want) => {
        let op = await operation(opId);
        for (let i = 0; i < 60 && op.status !== want; i++) {
            await new Promise(r => setTimeout(r, 250));
            op = await operation(opId);
        }
        return op;
    };

    const before = await state();

    // 1. One batch, every op: a frame; a Tag in it with its label set to "Shipped"; a List in it with one more row (Plus); the frame's fill bound to a colour variable.
    const queued = await tool(token, 'apply_changes', {
        file_id: fileId, label: 'Add a shipped tag',
        ops: [
            { op: 'addLayer', id: 'agent-stage', kind: 'frame', name: 'Agent stage', x: 0, y: 0, w: 360, h: 320 },
            { op: 'insertInstance', id: 'agent-tag', component_id: tagMaster, parent_id: 'agent-stage', x: 40, y: 40 },
            { op: 'setProp', layer_id: 'agent-tag', prop: 'label', value: 'Shipped' },
            { op: 'insertInstance', id: 'agent-list', component_id: listMaster, parent_id: 'agent-stage', x: 0, y: 100 },
            { op: 'fillSlot', layer_id: 'agent-list', slot: 'items' },
            { op: 'bindVariable', layer_id: 'agent-stage', prop: 'fills.0', variable_id: colorVar },
        ],
    });
    assert.equal(queued.isError, false, queued.text);
    const queuedOp = JSON.parse(queued.text);
    assert.ok(queuedOp.open_tabs >= 1, 'the open tab is listening');

    // The canvas updates live: the instance is in the frame and its label text reads "Shipped".
    await page.waitForFunction(() => {
        const doc = window.midas.doc;
        return !!doc.get('agent-stage') && doc.descendants('agent-stage').some(n => n.type === 'text' && n.text === 'Shipped');
    }, null, { timeout: 20000 });
    const applied = await waitFor(queuedOp.operation.id, 'applied');
    assert.equal(applied.status, 'applied', `the batch is reported applied (${applied.reason ?? ''})`);
    assert.equal(typeof applied.version, 'number');
    const after = await state();
    assert.equal(after.undo, before.undo + 1, 'the batch is one undo step');
    assert.equal(await listRows(), 3, 'Plus added a row to the List (two from its seed)');
    assert.equal(await page.evaluate(([id, v]) => window.midas.doc.get(id).vars?.['fills.0'] === v, ['agent-stage', colorVar]), true, 'the frame fill is bound to the variable');
    await settle(page, 6);
    await page.screenshot({ path: `${ARTIFACTS}/agent-ops-applied.png` });

    // 2. One undo takes the whole batch back.
    await page.evaluate(() => window.midas.actions.undo());
    await settle(page, 4);
    assert.equal(await page.evaluate(() => !!window.midas.doc.get('agent-stage')), false, 'one undo removes the frame and its instance');
    const undone = await state();
    assert.equal(canon(undone.pages), canon(before.pages), `the layers are as before the batch: ${firstDifference(before.pages, undone.pages)}`);

    // 3. A batch that fails a check (its second op names a layer that is not on the page) changes nothing.
    const bad = await tool(token, 'apply_changes', {
        file_id: fileId, label: 'A broken batch',
        ops: [
            { op: 'addLayer', id: 'agent-broken', kind: 'frame', name: 'Broken', x: 0, y: 0, w: 100, h: 100 },
            { op: 'setProp', layer_id: 'no-such-layer', prop: 'label', value: 'Nope' },
        ],
    });
    const badOp = await waitFor(JSON.parse(bad.text).operation.id, 'rejected');
    assert.equal(badOp.status, 'rejected');
    assert.match(badOp.reason, /no-such-layer/);
    const rejected = await state();
    assert.equal(canon(rejected.pages), canon(before.pages), `a rejected batch leaves the layers as they were: ${firstDifference(before.pages, rejected.pages)}`);
    assert.equal(rejected.undo, undone.undo, 'and leaves no step in the undo history');
    assert.deepEqual(errors, [], 'no page errors');
});
