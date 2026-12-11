// Parity rule for motion (docs/parity.md §3.3): only opacity, transform, background-color, border-color and outline-color may be
// transitioned, and every transition is switched off under prefers-reduced-motion. The three properties below are used today and
// are NOT yet decided against the rule; each is listed so a new one fails the test. Remove an entry when its template changes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BUILT_IN_TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { buttonModel } from '../../../scripts/button-model.mjs';
import { inputModel } from '../../../scripts/input-model.mjs';

const ALLOWED = ['opacity', 'transform', 'background-color', 'border-color', 'outline-color'];
// Open decisions (docs/parity.md §3.3 vs the code, 2026-12-11): box-shadow (Card border-color and shadow), width (Switch handle),
// and outline-offset (the focus ring of Button and Input, which the P0 motion change now reads from Motion Duration).
const KNOWN_EXCEPTIONS = {
    'antd-card': ['box-shadow', 'border-color'],
    switch: ['width', 'background-color'],
    button: ['outline-offset', 'outline-color'],
    input: ['outline-offset', 'outline-color'],
};

/** The properties of every `transition:` declaration in a stylesheet. */
function transitionProps(css) {
    const out = new Set();
    for (const [, list] of css.matchAll(/transition:\s*([^;]+);/g)) {
        for (const part of list.split(/,(?![^(]*\))/)) {
            const prop = part.trim().split(/\s+/)[0];
            if (prop && prop !== 'none') out.add(prop);
        }
    }
    return [...out];
}

test('the schema transitions of every built-in template are allowed or a known exception', () => {
    for (const [id, template] of BUILT_IN_TEMPLATES) {
        const props = [
            ...(template.motion?.transitions ?? []).flatMap(t => t.props),
            ...Object.keys(template.motion?.exit?.to ?? {}),
        ];
        const bad = props.filter(p => !ALLOWED.includes(p) && !(KNOWN_EXCEPTIONS[id] ?? []).includes(p));
        assert.deepEqual(bad, [], `${id} transitions ${bad.join(', ')} outside the parity rule`);
    }
});

test('the exported Button and Input transition only allowed or known properties, and switch them off under reduced motion', () => {
    const bm = buttonModel({ colors: ['primary'], variantModes: ['solid'] });
    const im = inputModel();
    const frame = { id: 'm', name: 'X', type: 'frame', layout: 'horizontal' };
    const exports = {
        button: generateComponent(BUILT_IN_TEMPLATES.get('button'), bm.binding, { collections: bm.collections, items: bm.items }, 'Button', frame, () => []).files['Button.css'],
        input: generateComponent(BUILT_IN_TEMPLATES.get('input'), im.binding, { collections: im.collections, items: im.items }, 'Input', frame, () => []).files['Input.css'],
    };
    for (const [id, css] of Object.entries(exports)) {
        const bad = transitionProps(css).filter(p => !ALLOWED.includes(p) && !(KNOWN_EXCEPTIONS[id] ?? []).includes(p));
        assert.deepEqual(bad, [], `${id} export transitions ${bad.join(', ')} outside the parity rule`);
        assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?transition: none;/, `${id} has a reduced-motion rule that stops its transitions`);
    }
});
