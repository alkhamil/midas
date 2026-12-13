// Rating, Slider, Calendar, Time Picker and Date Picker (Modula batch 3, P1): the stars filled by value, the slider's ratio widths, and what each of the others draws and does.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { templateDependencies } from '../src/behavior-engine/design-system.js';
import { filledByValue } from '../src/behavior-engine/box-status.js';
import { shareOf, ratioShare, ratioPx } from '../src/behavior-engine/ratio.js';
import { modelFor, instanceFor } from './helpers/box-template.js';

const get = id => TEMPLATES.get(id);
const layers = (template, props) => instanceFor(modelFor(template), props).slice(1).map(n => n.behavior?.slot ?? n.behavior?.group ?? n.propBind?.slot ?? n.name);
const exportOf = (template, name) => {
    const model = modelFor(template);
    const out = generateComponent(template, model.binding, model.variables, name, model.frame, id => model.created.filter(n => n.parentId === id));
    assert.deepEqual(out.problems, []);
    return { jsx: out.files[`${name}.tsx`] ?? out.files[`${name}.jsx`], css: out.files[`${name}.css`] };
};

test('every schema of the batch is valid', () => {
    for (const id of ['antd-rating-star', 'antd-rating', 'antd-slider']) assert.deepEqual(validateTemplateSchema(get(id)), [], id);
});

test('the Rating holds `max` stars, the first `value` filled, and depends on the star', () => {
    const [stars] = get('antd-rating').slots;
    assert.equal(stars.count, 'max');
    assert.deepEqual(stars.fillBy, { value: 'value', prop: 'filled' });
    assert.deepEqual(templateDependencies(get('antd-rating'), [...TEMPLATES.values()]), ['antd-rating-star']);
    assert.deepEqual(filledByValue(3, 5), [true, true, true, false, false]);
    assert.deepEqual(filledByValue(0, 3), [false, false, false]);
    assert.deepEqual(filledByValue(9, 2), [true, true]);
    assert.deepEqual(filledByValue(NaN, 2), [false, false]);
    assert.deepEqual(filledByValue(2.9, 4), [true, true, false, false], 'a part of a star does not fill it');
});

test('a star is the warning colour while filled and the disabled colour while empty', () => {
    const star = get('antd-rating-star');
    assert.equal(star.tokenRoles.fg, 'fg-disabled');
    assert.equal(star.tokenRoles['fg-filled'], 'preset-warning-solid');
    assert.equal(star.persistentStates.filled.tokens.fg, 'fg-filled');
    assert.equal(star.icons[0].role, 'star');
});

test('the share a layer covers is its stretch of the scale, clamped, and the width is that share of the rail less the thumbs', () => {
    assert.equal(shareOf(40, 0, 100), 0.4);
    assert.equal(shareOf(150, 0, 100), 1);
    assert.equal(shareOf(-5, 0, 100), 0);
    assert.equal(shareOf(5, 10, 10), 0, 'an empty span covers nothing');
    assert.equal(shareOf('x', 0, 100), 0);
    assert.equal(ratioShare({ from: 20, to: 60, min: 0, max: 100 }), 0.4);
    assert.equal(ratioShare({ from: 60, to: 20, min: 0, max: 100 }), 0, 'a backwards stretch is nothing');
    assert.equal(ratioPx({ from: 0, to: 50, min: 0, max: 100, total: 240, reserve: 20 }), 110);
    assert.equal(ratioPx({ from: 20, to: 60, min: 0, max: 100, total: 240, reserve: 40 }), 80);
});

test('the Slider has the lead and the first thumb only in range, and writes its widths from the value', () => {
    const slider = get('antd-slider');
    const single = layers(slider, { range: false });
    assert.ok(single.includes('fill') && single.includes('thumb') && !single.includes('lead') && !single.includes('thumbStart'));
    const range = layers(slider, { range: true });
    assert.ok(range.includes('lead') && range.includes('thumbStart'));
    assert.deepEqual(slider.ratio.layers, [{ layer: 'lead', to: 'start' }, { layer: 'fill', to: 'value', from: 'start', fromIf: 'range' }]);
    assert.equal(slider.rootWidth, 240);
});

test('the Slider export takes the share of the rail less one thumb, or two in range, and writes the share from the props', () => {
    const { jsx, css } = exportOf(get('antd-slider'), 'Slider');
    assert.match(jsx, /'--antd-slider-ratio-fill': String\(ratioShare\(range \? start : min, value, min, max\)\)/);
    assert.match(jsx, /data-range=\{range \|\| undefined\}/);
    assert.match(jsx, /function ratioShare\(from, to, min, max\)/);
    assert.match(css, /\.antd-slider \.antd-slider-fill \{ width: calc\(\(100% - var\(--antd-slider-thumb-size\)\) \* var\(--antd-slider-ratio-fill\)\); \}/);
    assert.match(css, /\.antd-slider\[data-range\] \.antd-slider-fill \{ width: calc\(\(100% - var\(--antd-slider-thumb-size\) \* 2\) \* var\(--antd-slider-ratio-fill\)\); \}/);
});
