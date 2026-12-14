// Popups in the export (codegen popupLinesOf): the root takes a ref, the open state's listeners close the popup on an outside pointer-down, on Escape and on a
// pick (closeOnPick), move the focus with the arrows and pick with Enter; the trigger opens on Enter and Space. The same rules as Play (popup.js), read from
// the schema: the Select is the template that declares them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { modelFor, instanceFor } from './helpers/box-template.js';
import { toDomTree } from '../src/prototype/dom-tree.js';
import { popupBoxOf } from '../src/behavior-engine/display.js';
import { TEMPLATES } from '../src/behavior-engine/registry.js';

const select = () => {
    const model = modelFor(TEMPLATES.get('antd-select'));
    return generateComponent(model.template, model.binding, model.variables, 'Select', model.frame, id => model.created.filter(n => n.parentId === id));
};

test('the export of a popup Select holds a ref on the root and the React hooks it needs', () => {
    const out = select();
    assert.deepEqual(out.problems, []);
    const jsx = out.files['Select.tsx'];
    assert.match(jsx, /^import \{ forwardRef, useState, useEffect, useRef \} from 'react';/m);
    assert.match(jsx, /const \[open, setOpen\] = useState\(false\);/);
    assert.match(jsx, /const rootRef = useRef\(null\);/);
    assert.match(jsx, /ref=\{rootRef\}/);
});

test('the open listeners close on an outside pointer-down, on Escape, and on a pick that closeOnPick names', () => {
    const jsx = select().files['Select.tsx'];
    assert.match(jsx, /if \(!open\) return;/, 'no listener while the popup is closed');
    assert.match(jsx, /root\?\.querySelector\("\.antd-select-optionsBox"\)/, 'the listeners reach the box the export draws');
    assert.match(jsx, /document\.addEventListener\("pointerdown", onDown\)/);
    assert.match(jsx, /if \(!root\?\.contains\(e\.target\)\) setOpen\(false\);/);
    assert.match(jsx, /if \(e\.key === "Escape"\) \{ setOpen\(false\); root\?\.querySelector\("\.antd-select-trigger"\)\?\.focus\(\); return; \}/, 'Escape returns the focus to the trigger');
    assert.match(jsx, /const onPick = \(e\) => \{ if \(true\) \{ setOpen\(false\); root\?\.querySelector\("\.antd-select-trigger"\)\?\.focus\(\); \} \};/, 'a pick returns the focus to the trigger');
    assert.match(jsx, /boxEl\(\)\?\.removeEventListener\("click", onPick\);/, 'the listeners are removed when it closes');
});

test('the arrows move the focus through the options and Enter picks the focused one; the nextOption rule is embedded', () => {
    const jsx = select().files['Select.tsx'];
    assert.match(jsx, /const to = nextOption\(at, e\.key, list\.map\(c => !c\.hasAttribute\("aria-disabled"\)\)\); if \(to >= 0\) list\[to\]\.focus\(\);/, 'the arrows, Home and End move the focus past disabled options');
    assert.match(jsx, /\["ArrowDown", "ArrowUp", "Home", "End"\]\.includes\(e\.key\)/);
    assert.match(jsx, /if \(e\.key === "Enter" && at >= 0 && !list\[at\]\.hasAttribute\("aria-disabled"\)\) \{ e\.preventDefault\(\); list\[at\]\.click\(\); \}/);
    assert.match(jsx, /function nextOption\(current: number, key: string, enabled: boolean\[\]\): number \{/);
    assert.match(jsx, /options\.find\(c => c\.getAttribute\("aria-selected"\) === "true"\) \?\? options\.find\(c => !c\.hasAttribute\("aria-disabled"\)\)\)\?\.focus\(\);/, 'opening focuses the selected, else the first enabled, option');
    assert.match(jsx, /setAttribute\("tabindex", "-1"\)/, 'the options are focusable by script only');
});

test('the trigger is focusable and opens on Enter or Space, through its own click (so a disabled one does not)', () => {
    const jsx = select().files['Select.tsx'];
    assert.match(jsx, /tabIndex=\{0\} onKeyDown=\{\(e\) => \{ if \(\(e\.key === "Enter" \|\| e\.key === " "\) && e\.target === e\.currentTarget\) \{ e\.preventDefault\(\); e\.currentTarget\.click\(\); \} \}\}/);
    assert.match(jsx, /onClick=\{\(\) => \{ if \(!\(disabled\)\) setOpen\(!open\); \}\}/);
});

test('the stylesheet hides the options box until the root carries the open attribute, and places it under the root', () => {
    const css = select().files['Select.css'];
    assert.match(css, /\.antd-select \{ position: relative; \}/);
    assert.match(css, /\.antd-select:not\(\[data-open\]\) \.antd-select-optionsBox \{ display: none; opacity: 0;/);
    assert.match(css, /\.antd-select-optionsBox \{ position: absolute; z-index: var\(--z-dropdown\); left: 0; right: 0; \}/);
});

test('Play and the export resolve the popup to the same box, the one the slot names', () => {
    const template = TEMPLATES.get('antd-select');
    const popup = template.popups[0];
    assert.equal(popupBoxOf(template, popup), 'optionsBox');
    // The export: the stylesheet and the listeners both name the box's class.
    assert.match(select().files['Select.css'], /\.antd-select-optionsBox \{ position: absolute/);
    assert.match(select().files['Select.tsx'], /root\?\.querySelector\("\.antd-select-optionsBox"\)/);
    // Play: the element that carries the popup attribute is drawn with that class.
    const model = modelFor(template);
    const nodes = instanceFor(model, {});
    const { root } = toDomTree({ pages: [{ id: 'p', name: 'S', nodes: [model.frame, ...model.created, ...nodes] }], variables: model.variables, assets: {} }, nodes[0].id);
    const walk = n => [n, ...(n.children ?? []).flatMap(walk)];
    const shown = walk(root).filter(n => n.attrs?.['data-popup'] !== undefined);
    assert.equal(shown.length, 1);
    assert.equal(shown[0].attrs.class, 'antd-select-optionsBox');
});
