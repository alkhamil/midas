// Motion parity rule (docs/parity.md §3.3, decision 2026-12-11). Always allowed: opacity, transform, background-color, border-color,
// outline-color. Three properties are allowed with conditions, each only on the template named:
//   box-shadow:    Card (and Modal, when it has motion): a shadow token, duration-base or duration-slow, easing-out.
//   outline-offset: the focus ring of Button and Input, paired with outline-color, duration-fast or duration-base.
//   width:         the Switch handle only.
// Anything else (height, top, left, layout, or one of the three used outside its condition) fails.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BUILT_IN_TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { buttonModel } from '../../../scripts/button-model.mjs';
import { inputModel } from '../../../scripts/input-model.mjs';

const ALWAYS = ['opacity', 'transform', 'background-color', 'border-color', 'outline-color'];
const DURATION_BASE = 'var(--motion-duration-base)', DURATION_SLOW = 'var(--motion-duration-slow)', DURATION_FAST = 'var(--motion-duration-fast)';
const EASING_OUT = 'var(--motion-easing-out)';

/**
 * Whether one transition of one template may use a property. `entry` is the transition as the schema or the export writes it
 * (duration and timing), `templateId` the template's registry id. Returns null when allowed, else the reason it is not.
 */
function conditionProblem(prop, templateId, entry) {
    if (ALWAYS.includes(prop)) return null;
    if (prop === 'box-shadow') {
        if (templateId !== 'antd-card') return 'box-shadow is only for the elevation of Card and Modal';
        if (![DURATION_BASE, DURATION_SLOW].includes(entry.duration)) return 'box-shadow needs duration-base or duration-slow';
        if (entry.timing !== EASING_OUT) return 'box-shadow needs easing-out';
        return null;
    }
    if (prop === 'outline-offset') {
        if (templateId !== 'button' && templateId !== 'input') return 'outline-offset is only for the focus ring of Button and Input';
        if (!entry.paired) return 'outline-offset must be paired with outline-color';
        if (![DURATION_FAST, DURATION_BASE].includes(entry.duration)) return 'outline-offset needs duration-fast or duration-base';
        return null;
    }
    if (prop === 'width') return templateId === 'switch' ? null : 'width is only for the Switch handle';
    return `${prop} is not allowed by the motion parity rule`;
}

/** The properties of every `transition:` declaration in a stylesheet, each with its duration, timing and whether outline-color rides with it. */
function transitionsOf(css) {
    const out = [];
    for (const [, list] of css.matchAll(/transition:\s*([^;]+);/g)) {
        // `none` (and the reduced-motion `none !important`) is no transition.
        const parts = list.split(/,(?![^(]*\))/).map(p => p.trim()).filter(p => p && !/^none( !important)?$/.test(p));
        const paired = parts.some(p => p.startsWith('outline-color'));
        for (const part of parts) {
            const tokens = part.split(/\s+(?![^(]*\))/);
            out.push({ prop: tokens[0], duration: tokens[1], timing: tokens.slice(2).join(' '), paired });
        }
    }
    return out;
}

test('every schema transition of a built-in template follows the parity rule', () => {
    for (const [id, template] of BUILT_IN_TEMPLATES) {
        const problems = [];
        for (const t of template.motion?.transitions ?? []) {
            for (const prop of t.props) {
                const reason = conditionProblem(prop, id, { duration: t.duration, timing: t.timing, paired: t.props.includes('outline-color') });
                if (reason) problems.push(`${prop}: ${reason}`);
            }
        }
        for (const prop of Object.keys(template.motion?.exit?.to ?? {})) {
            const reason = conditionProblem(prop, id, { duration: template.motion.exit.duration, timing: template.motion.exit.timing });
            if (reason) problems.push(`exit ${prop}: ${reason}`);
        }
        assert.deepEqual(problems, [], `${id}`);
    }
});

test('the exported Button and Input follow the rule, and their transitions stop under reduced motion', () => {
    const bm = buttonModel({ colors: ['primary'], variantModes: ['solid'] });
    const im = inputModel();
    const frame = { id: 'm', name: 'X', type: 'frame', layout: 'horizontal' };
    const exports = {
        'antd-button': generateComponent(BUILT_IN_TEMPLATES.get('button'), bm.binding, { collections: bm.collections, items: bm.items }, 'Button', frame, () => []).files['Button.css'],
        'input': generateComponent(BUILT_IN_TEMPLATES.get('input'), im.binding, { collections: im.collections, items: im.items }, 'Input', frame, () => []).files['Input.css'],
    };
    for (const [css, id] of [[exports['antd-button'], 'button'], [exports.input, 'input']]) {
        const problems = transitionsOf(css).map(t => { const reason = conditionProblem(t.prop, id, t); return reason ? `${t.prop}: ${reason}` : null; }).filter(Boolean);
        assert.deepEqual(problems, [], `${id} export`);
        assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?transition: none !important;/, `${id} reduced motion`);
    }
});

test('a property outside the rule fails: height, a box-shadow on Button, a width on Card', () => {
    assert.match(conditionProblem('height', 'antd-card', {}), /not allowed/);
    assert.match(conditionProblem('box-shadow', 'button', { duration: DURATION_BASE, timing: EASING_OUT }), /only for the elevation/);
    assert.match(conditionProblem('width', 'antd-card', {}), /only for the Switch handle/);
    assert.equal(conditionProblem('width', 'switch', {}), null);
});
