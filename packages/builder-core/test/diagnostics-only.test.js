// diagnoseDocument with `only` (the Behavior tab of one layer) finds, for those layers, exactly what the whole-document check finds.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildBehaviorFixture } from '../../../scripts/make-behavior-fixture.js';
import { diagnoseDocument } from '../src/behavior-engine/diagnostics.js';

test('every master and instance: `only` gives that layer the findings of the whole check', () => {
    const doc = buildBehaviorFixture();
    const all = diagnoseDocument(doc);
    const layers = doc.pages.flatMap(p => p.nodes).filter(n => n.behavior && ('templateId' in n.behavior || 'props' in n.behavior));
    assert.ok(layers.length > 0 && all.some(f => f.nodeId), 'the fixture has bound layers with findings');
    for (const n of layers) {
        const mine = f => f.nodeId === n.id;
        assert.deepEqual(diagnoseDocument(doc, { only: new Set([n.id]) }).filter(mine), all.filter(mine), n.name);
    }
});
