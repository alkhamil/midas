// A persistent state swaps a token for another of the same dimension: the state's token must sit in the same token group as the base
// (planStateBindings looks it up in that dimension's collection, and skips a group whose token is missing, silently).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';

const groupOf = (template, token) => Object.keys(template.tokens).find(g => template.tokens[g].includes(token));

test('every persistent state token sits in the same token group as the base token it replaces', () => {
    const problems = [];
    for (const template of TEMPLATES.values()) {
        for (const [state, def] of Object.entries(template.persistentStates)) {
            if (def.as !== undefined || def.inert === true) continue;
            for (const [base, stateToken] of Object.entries(def.tokens ?? {})) {
                const from = groupOf(template, base), to = groupOf(template, stateToken);
                if (from !== to) problems.push(`${template.id} ${state}: ${base} (${from}) is swapped for ${stateToken} (${to})`);
            }
        }
    }
    assert.deepEqual(problems, []);
});
