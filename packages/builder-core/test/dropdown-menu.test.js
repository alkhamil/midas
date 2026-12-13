// Dropdown Menu (antd Dropdown with a menu): a trigger Button and a list of Nav Items that a press on the trigger opens as a popup. The schema, the slots and the
// popup rules (the same generic ones as the Select's: popup.js in Play, popupLinesOf in the export).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { templateDependencies } from '../src/behavior-engine/design-system.js';
import { popupBoxOf } from '../src/behavior-engine/display.js';
import { modelFor } from './helpers/box-template.js';

const menu = TEMPLATES.get('antd-dropdown-menu');
const exportOf = () => {
    const model = modelFor(menu);
    return generateComponent(menu, model.binding, model.variables, 'DropdownMenu', model.frame, id => model.created.filter(n => n.parentId === id));
};

test('the schema is valid and the menu depends on the Button and the Nav Item', () => {
    assert.deepEqual(validateTemplateSchema(menu), []);
    assert.deepEqual(templateDependencies(menu, [...TEMPLATES.values()]).sort(), ['antd-nav-item', 'button', 'icon-button']);
});

test('the trigger takes a Button or an Icon Button and starts with a Button; the items take Nav Items only and start with three', () => {
    const [trigger, items] = menu.slots;
    assert.deepEqual(trigger.accepts, ['button', 'icon-button']);
    assert.equal(trigger.onlyAccepts, true);
    assert.equal(trigger.seedOnCreate, true);
    assert.deepEqual(trigger.seed, [{ template: 'button', follow: { size: 'size' } }]);
    assert.deepEqual(items.accepts, ['antd-nav-item']);
    assert.equal(items.onlyAccepts, true);
    assert.equal(items.start, 3);
    assert.equal(items.box, 'menuBox');
});

test('the trigger opens the menu box, which closes on a pick, and the box is drawn with the list tokens', () => {
    assert.deepEqual(menu.press, [{ slot: 'trigger', toggleState: 'open' }]);
    assert.deepEqual(menu.popups, [{ slot: 'items', state: 'open', closeOnPick: true }]);
    assert.equal(popupBoxOf(menu, menu.popups[0]), 'menuBox');
    assert.equal(menu.tokenRoles.shadow, 'shadow-float');
    assert.deepEqual(Object.keys(menu.display.menuBox).sort(), ['fill', 'paddingX', 'paddingY', 'radius', 'shadow', 'stroke', 'strokeWidth']);
});

test('the export holds the open state and the popup listeners, and the box is as wide as its items', () => {
    const out = exportOf();
    assert.deepEqual(out.problems, []);
    const jsx = out.files['DropdownMenu.tsx'] ?? out.files['DropdownMenu.jsx'];
    assert.match(jsx, /const \[open, setOpen\] = useState\(false\);/);
    assert.match(jsx, /document\.addEventListener\("pointerdown", onDown\)/);
    assert.match(jsx, /antd-dropdown-menu-menuBox/);
    assert.match(out.files['DropdownMenu.css'], /\.antd-dropdown-menu-menuBox \{ position: absolute; z-index: var\(--z-dropdown\); left: 0; min-width: 100%; width: max-content; \}/, 'at least the trigger width, and as wide as its items');
});
