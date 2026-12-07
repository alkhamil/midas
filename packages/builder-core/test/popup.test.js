// Popups in Play (popup.js): placement flips and clamps, the outside click, the pick, the keys. Driven over small element-like objects, no DOM.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { popupSide, nextOption, placePopup, closeOutsidePopups, closeOnPick, popupKey } from '../src/prototype/popup.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { groupPressAttrsOf, popupAttrsOf } from '../src/behavior-engine/display.js';

/** A minimal element: attributes, children, a parent, and the three queries popup.js makes. */
function el(attrs = {}, { parent = null, rect = null } = {}) {
    const node = {
        attrs: { ...attrs }, children: [], parentElement: parent, focused: false, clicks: 0, style: {},
        rect,
        hasAttribute: n => n in node.attrs,
        getAttribute: n => (n in node.attrs ? node.attrs[n] : null),
        setAttribute: (n, v) => { node.attrs[n] = v; },
        removeAttribute: n => { delete node.attrs[n]; },
        closest(sel) { for (let cur = node; cur; cur = cur.parentElement) if (cur.matches(sel)) return cur; return null; },
        matches: sel => sel.startsWith('[') && sel.slice(1, -1) in node.attrs,
        contains(target) { for (let cur = target; cur; cur = cur.parentElement) if (cur === node) return true; return false; },
        querySelectorAll(sel) { const out = []; const walk = n => n.children.forEach(c => { if (c.matches(sel)) out.push(c); walk(c); }); walk(node); return out; },
        getBoundingClientRect: () => node.rect ?? { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 },
        click() { node.clicks += 1; },
        focus() { node.focused = true; },
    };
    if (parent) parent.children.push(node);
    return node;
}

/** A Select in Play: a root (the press root) with a trigger and a shown options box holding two options. */
function select({ open = true, closeOnPick = true } = {}) {
    const root = el({ 'data-press-root': '', ...(open ? { 'data-open': '' } : {}) });
    const trigger = el({ 'data-press': 'toggle', 'data-press-attr': 'data-open' }, { parent: root });
    const box = el({ 'data-popup': 'data-open', ...(closeOnPick ? { 'data-popup-pick': 'close' } : {}) }, { parent: root });
    const a = el({ 'data-toggle': 'data-active', 'data-toggle-exclusive': '' }, { parent: box });
    const b = el({ 'data-toggle': 'data-active', 'data-toggle-exclusive': '' }, { parent: box });
    return { root, trigger, box, a, b, scope: root };
}

test('a popup opens below its trigger when the window has room, and above it when it does not', () => {
    assert.equal(popupSide({ spaceBelow: 300, spaceAbove: 500, height: 200 }), 'below');
    assert.equal(popupSide({ spaceBelow: 50, spaceAbove: 500, height: 200 }), 'above');
    // No room either way: the side with more room.
    assert.equal(popupSide({ spaceBelow: 50, spaceAbove: 80, height: 200 }), 'above');
    assert.equal(popupSide({ spaceBelow: 80, spaceAbove: 50, height: 200 }), 'below');
});

test('placing a popup near the bottom flips it above the root, and near the right edge keeps it inside the window', () => {
    const win = { innerHeight: 600, innerWidth: 800 };
    const doc = { defaultView: win };
    const root = { ownerDocument: doc, getBoundingClientRect: () => ({ top: 560, bottom: 580, left: 700, right: 940 }) };
    const box = { style: {}, attrs: {}, getBoundingClientRect: () => ({ height: 200, width: 240 }), setAttribute(n, v) { this.attrs[n] = v; } };
    placePopup(root, box);
    assert.equal(box.attrs['data-popup-side'], 'above');
    assert.equal(box.style.bottom, '100%');
    assert.equal(box.style.top, '');
    assert.equal(box.style.right, '0', 'the popup would run past the right edge, so it hangs from the root\'s right side');
});

test('nextOption steps and wraps through the enabled options; Home and End take the first and the last enabled one', () => {
    const all = [true, true, true];
    assert.equal(nextOption(-1, 'ArrowDown', all), 0);
    assert.equal(nextOption(2, 'ArrowDown', all), 0);
    assert.equal(nextOption(-1, 'ArrowUp', all), 2);
    assert.equal(nextOption(0, 'ArrowUp', all), 2);
    assert.equal(nextOption(0, 'ArrowDown', []), -1);
    assert.equal(nextOption(1, 'Home', all), 0);
    assert.equal(nextOption(1, 'End', all), 2);
    // A disabled option is skipped by the arrows, and Home and End do not land on it.
    assert.equal(nextOption(0, 'ArrowDown', [true, false, true]), 2);
    assert.equal(nextOption(-1, 'ArrowDown', [false, true, true]), 1);
    assert.equal(nextOption(1, 'Home', [false, true, true]), 1);
    assert.equal(nextOption(1, 'End', [true, true, false]), 1);
    assert.equal(nextOption(0, 'ArrowDown', [true, false, false]), 0, 'the only enabled option wraps to itself');
});

test('an outside click closes a shown popup; a click on the trigger it toggles does not', () => {
    const s = select();
    const outside = el({});
    closeOutsidePopups(s.scope, s.trigger);
    assert.ok(s.root.hasAttribute('data-open'), 'the trigger is inside the root');
    closeOutsidePopups(s.scope, outside);
    assert.equal(s.root.hasAttribute('data-open'), false);
});

test('a pick closes a closeOnPick popup when it selects an option, and leaves it open when the pick turns the option off', () => {
    const s = select();
    s.a.setAttribute('data-active', '');
    closeOnPick(s.a);
    assert.equal(s.root.hasAttribute('data-open'), false);
    const multi = select({ closeOnPick: false });
    multi.a.setAttribute('data-active', '');
    closeOnPick(multi.a);
    assert.ok(multi.root.hasAttribute('data-open'));
    const off = select();
    closeOnPick(off.a); // data-active is not set: the pick turned nothing on
    assert.ok(off.root.hasAttribute('data-open'));
});

test('keys in a shown popup: Escape closes it, the arrows move the focus, Enter picks the focused option', () => {
    const s = select();
    assert.equal(popupKey(s.scope, 'ArrowDown', null), true);
    assert.equal(s.a.focused, true, 'the first option takes the focus');
    assert.equal(popupKey(s.scope, 'ArrowDown', s.a), true);
    assert.equal(s.b.focused, true);
    assert.equal(popupKey(s.scope, 'Enter', s.b), true);
    assert.equal(s.b.clicks, 1);
    assert.equal(popupKey(s.scope, 'Escape', s.b), true);
    assert.equal(s.root.hasAttribute('data-open'), false, 'Escape closed it');
    assert.equal(popupKey(s.scope, 'Escape', s.b), false, 'with nothing shown Escape is not taken');
});

test('Enter or Space on a focused toggle that opens a popup clicks it; a disabled one does not', () => {
    const s = select({ open: false });
    s.trigger.setAttribute('data-press', 'toggle');
    assert.equal(popupKey(s.scope, 'Enter', s.trigger), true);
    assert.equal(s.trigger.clicks, 1);
    s.trigger.attrs['aria-disabled'] = 'true';
    assert.equal(popupKey(s.scope, ' ', s.trigger), false);
});

test('the Select: its trigger is a toggleState press on the group, its options box a popup that closes on pick, and the schema is valid', () => {
    const select = TEMPLATES.get('antd-select');
    assert.deepEqual(validateTemplateSchema(select, { templateIds: new Set(TEMPLATES.keys()) }), []);
    assert.deepEqual(groupPressAttrsOf(select, 'trigger'), { 'data-press': 'toggle', 'data-press-attr': 'data-open', tabindex: '0' });
    assert.deepEqual(groupPressAttrsOf(select, 'optionsBox'), {}, 'only a toggleState press makes a group pressable');
    assert.deepEqual(popupAttrsOf(select, 'optionsBox'), { 'data-popup': 'data-open', 'data-popup-pick': 'close' });
});

test('a popup must name a box slot and a toggleState press that shows it', () => {
    const base = TEMPLATES.get('antd-select');
    const bad = { ...base, popups: [{ slot: 'trigger', state: 'open' }] };
    assert.ok(validateTemplateSchema(bad, { templateIds: new Set() }).some(p => p.includes('popup "trigger" is not a box slot')));
    const noState = { ...base, popups: [{ slot: 'options', state: 'closed' }] };
    assert.ok(validateTemplateSchema(noState, { templateIds: new Set() }).some(p => p.includes('needs a toggleState press for "closed"')));
});
