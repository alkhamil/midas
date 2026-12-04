// Select: a trigger whose text is the label of the selected option, and an option list of Select Option instances (exclusive, one selected). The mirror
// (the slot's `mirror`) writes the label into the trigger's text; in Play, applyMirror does the same on a click.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { applyMirror } from '../src/prototype/mirror.js';

const select = TEMPLATES.get('antd-select');
const option = TEMPLATES.get('antd-select-option');
const templateIds = new Set(TEMPLATES.keys());

test('Select and Select Option are registered and valid; the list takes Select Option only, with a selection and a mirror', () => {
    assert.ok(select && option, 'both are in the registry');
    assert.deepEqual(validateTemplateSchema(select, { templateIds }), []);
    assert.deepEqual(validateTemplateSchema(option, { templateIds }), []);
    const options = select.slots.find(s => s.id === 'options');
    assert.deepEqual(options.accepts, ['antd-select-option']);
    assert.equal(options.onlyAccepts, true);
    assert.equal(options.selected, 'active');
    assert.equal(options.mirror, 'triggerText');
    assert.equal(option.toggle.exclusive, true);
    assert.equal(option.toggle.prop, 'active');
});

test('mirror must name an anatomy text of the owner, and needs the selection', () => {
    const options = select.slots.find(s => s.id === 'options');
    const bad = (slot, anatomy = select.anatomy) => validateTemplateSchema({ ...select, anatomy, slots: [{ ...options, ...slot }] }, { templateIds });
    assert.ok(bad({ mirror: 'chevron' }).some(p => p.includes('mirror')), 'a non-text layer is refused');
    assert.ok(bad({ mirror: 'nope' }).some(p => p.includes('mirror')), 'an unknown layer is refused');
    assert.ok(bad({ selected: undefined }).some(p => p.includes('mirror')), 'a mirror without a selection is refused');
});

/** A fake DOM element: the attributes, the parent, and the one query applyMirror makes. */
function element(attrs, { parent = null, query = () => null, text = '' } = {}) {
    return {
        attrs, parentElement: parent, textContent: text,
        getAttribute: n => (n in attrs ? attrs[n] : null),
        hasAttribute: n => n in attrs,
        querySelector: query,
    };
}

test('applyMirror copies the clicked option label into the trigger text, and only for an option that is now selected', () => {
    const trigger = element({ 'data-mirror-to': '' }, { text: 'Apple' });
    const label = { textContent: 'Pear' };
    const box = element({ 'data-mirror-label': 'antd-select-option-label' }, { parent: element({}, { query: sel => (sel === '[data-mirror-to]' ? trigger : null) }) });
    const attrs = { 'data-toggle': 'data-active', 'data-toggle-exclusive': '', 'data-active': '' };
    const picked = element(attrs, { parent: box, query: sel => (sel === '.antd-select-option-label' ? label : null) });
    assert.equal(applyMirror(picked), true);
    assert.equal(trigger.textContent, 'Pear');

    // A disabled option the click did not select leaves the trigger as it was.
    delete attrs['data-active'];
    trigger.textContent = 'Apple';
    assert.equal(applyMirror(picked), false);
    assert.equal(trigger.textContent, 'Apple');
});

test('applyMirror does nothing for a control outside a mirrored box', () => {
    const lone = element({ 'data-toggle': 'data-checked', 'data-toggle-exclusive': '', 'data-checked': '' }, { parent: element({}) });
    assert.equal(applyMirror(lone), false);
});
