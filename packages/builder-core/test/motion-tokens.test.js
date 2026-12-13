// P0 Motion (docs/prioritas-p0-p3.md §3.2): two global collections, Motion Duration (numbers, ms) and Motion Easing (CSS text),
// one mode each. A template token of kind `duration` or `easing` resolves to its CSS text, and a type that does not fit is a mismatch.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { staticPlan, ANT_MAP } from '../src/base-tokens/importer.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { resolveTokens, cssVarOf } from '../src/behavior-engine/tokens.js';
import { motionRootCss, generateComponent } from '../src/behavior-engine/codegen.js';
import { BUILT_IN_TEMPLATES } from '../src/behavior-engine/registry.js';
import { buttonModel } from '../../../scripts/button-model.mjs';
import { motionModel } from '../../../scripts/motion-model.mjs';
import { BASE_SNAPSHOT, planFromSnapshot } from '../src/index.js';

const MOTION = {
    id: 'motion', name: 'Motion',
    element: { tag: 'div', attrs: {}, disabledState: 'disabled', blockClickProps: [] },
    anatomy: [{ id: 'label', kind: 'text', typography: 'label' }],
    primarySlot: 'label',
    props: {
        timing: { source: 'variable', collection: 'Motion Timing', modes: ['base'] },
        label: { source: 'literal', type: 'string', default: 'Label', node: { key: 'label', field: 'text' } },
        disabled: { source: 'literal', type: 'boolean', default: false },
    },
    tokens: { fromTiming: ['fade', 'ease', 'fadeWrong'] },
    tokenKinds: { fade: 'duration', ease: 'easing', fadeWrong: 'duration' },
};

const store = {
    collections: [{ id: 'mt', name: 'Motion Timing', modes: [{ id: 'base', name: 'Base' }] }],
    items: [
        { id: 'fade', name: 'fade', type: 'number', collectionId: 'mt', values: { base: 200 } },
        { id: 'ease', name: 'ease', type: 'string', collectionId: 'mt', values: { base: 'cubic-bezier(0.215, 0.61, 0.355, 1)' } },
        { id: 'fadeWrong', name: 'fadeWrong', type: 'string', collectionId: 'mt', values: { base: 'linear' } },
    ],
};

test('the mapping holds the six P0 motion variables: three durations in ms and three easings', () => {
    const plan = staticPlan(ANT_MAP);
    assert.deepEqual(plan.collections.filter(c => c.name.startsWith('Motion ')), [{ name: 'Motion Duration', modes: ['Base'] }, { name: 'Motion Easing', modes: ['Base'] }]);
    assert.deepEqual(plan.items.filter(i => i.collection.startsWith('Motion ')).map(i => [i.collection, i.name, i.type, i.values.Base.literal]), [
        ['Motion Duration', 'duration-fast', 'number', 100],
        ['Motion Duration', 'duration-base', 'number', 200],
        ['Motion Duration', 'duration-slow', 'number', 300],
        ['Motion Easing', 'easing-out', 'string', 'cubic-bezier(0.215, 0.61, 0.355, 1)'],
        ['Motion Easing', 'easing-in-out', 'string', 'cubic-bezier(0.645, 0.045, 0.355, 1)'],
        ['Motion Easing', 'easing-linear', 'string', 'linear'],
    ]);
});

test('a motion value that is neither a duration nor an easing is refused by name', () => {
    const bad = { ...ANT_MAP, Motion: { 'Motion Duration': { mode: 'Base', items: { 'duration-odd': -5 } } } };
    assert.throws(() => staticPlan(bad), /Motion Duration\/duration-odd must be a duration/);
});

test('the committed snapshot holds the same six variables, in the Base mode', () => {
    const plan = planFromSnapshot(BASE_SNAPSHOT);
    const motion = plan.items.filter(i => i.collection.startsWith('Motion '));
    assert.deepEqual(motion.map(i => i.name), ['duration-fast', 'duration-base', 'duration-slow', 'easing-out', 'easing-in-out', 'easing-linear']);
});

test('the schema accepts the duration and easing kinds, and refuses an unknown one', () => {
    const problems = validateTemplateSchema(MOTION);
    assert.ok(!problems.some(p => /has no kind/.test(p)), problems.join('; '));
    assert.match(validateTemplateSchema({ ...MOTION, tokenKinds: { ...MOTION.tokenKinds, fade: 'blur' } }).join('\n'), /token "fade" has no kind \(length, ratio, color, typography, effect, duration or easing\)/);
});

test('a duration token resolves to milliseconds and an easing token to its CSS text', () => {
    const out = resolveTokens(MOTION, { variables: { timing: 'mt' } }, { timing: 'base' }, store);
    assert.deepEqual(out.unresolved.map(u => [u.token, u.reason]), [['fadeWrong', 'type-mismatch']]);
    assert.equal(out.vars[cssVarOf('motion', 'fade')], '200ms');
    assert.equal(out.vars[cssVarOf('motion', 'ease')], 'cubic-bezier(0.215, 0.61, 0.355, 1)');
});

test(':root takes the Motion variables of the document, in ms and CSS text, and names a missing one as a problem', () => {
    const problems = [];
    const full = motionModel();
    const css = motionRootCss(full, problems);
    assert.deepEqual(problems, []);
    assert.match(css, /^:root \{\n {2}--motion-duration-fast: 100ms;\n/);
    assert.match(css, /--motion-easing-linear: linear;/);
    const lacking = motionRootCss({ collections: full.collections, items: full.items.filter(i => i.name !== 'easing-out') }, problems);
    assert.ok(!lacking.includes('--motion-easing-out'));
    assert.deepEqual(problems, [{ reason: 'motion-missing', variable: 'Motion Easing/easing-out' }]);
});

test('a Button export whose document has no Motion variables is refused, naming them (Generate base makes them)', () => {
    const bm = buttonModel({ colors: ['primary'], variantModes: ['solid'] });
    const withoutMotion = { collections: bm.collections.filter(c => !c.name.startsWith('Motion ')), items: bm.items.filter(i => !i.collectionId.startsWith('mo-')) };
    const out = generateComponent(BUILT_IN_TEMPLATES.get('button'), bm.binding, withoutMotion, 'Button', { id: 'm', name: 'Button', type: 'frame', layout: 'horizontal' }, () => []);
    assert.equal(out.files, null);
    assert.ok(out.problems.some(p => p.reason === 'motion-missing' && p.variable === 'Motion Duration/duration-fast'));
});
