// Tooltip, Popover and Drawer (Modula batch 1, P1): valid schemas, the structure each one starts with, and the popup / dismiss wiring they reuse from the Dropdown Menu and the Dialog.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { templateDependencies } from '../src/behavior-engine/design-system.js';
import { popupBoxOf } from '../src/behavior-engine/display.js';
import { modelFor, instanceFor } from './helpers/box-template.js';

const [tooltip, popover, drawer] = ['antd-tooltip', 'antd-popover', 'antd-drawer'].map(id => TEMPLATES.get(id));
const layers = (template, props) => instanceFor(modelFor(template), props).slice(1).map(n => n.behavior?.slot ?? n.behavior?.group ?? n.propBind?.slot ?? n.name);

test('every schema is valid and has the five Size steps', () => {
    for (const t of [tooltip, popover, drawer]) {
        assert.deepEqual(validateTemplateSchema(t), [], t.id);
        assert.deepEqual(t.props.size.modes, ['xs', 'sm', 'md', 'lg', 'xl'], t.id);
    }
});

test('the Tooltip has its text always and the leading icon only while its prop is on', () => {
    assert.ok(layers(tooltip, { hasLeading: false }).includes('label'));
    assert.ok(!layers(tooltip, { hasLeading: false }).includes('leading'));
    assert.ok(layers(tooltip, { hasLeading: true }).includes('leading'));
    assert.deepEqual(templateDependencies(tooltip, [...TEMPLATES.values()]), []);
});

test('the Popover opens its panel from the trigger and depends on the Button', () => {
    assert.deepEqual(popover.press, [{ slot: 'trigger', toggleState: 'open' }]);
    assert.equal(popupBoxOf(popover, popover.popups[0]), 'panelBox');
    assert.deepEqual(templateDependencies(popover, [...TEMPLATES.values()]).sort(), ['button', 'icon-button']);
    const jsx = (() => {
        const model = modelFor(popover);
        const out = generateComponent(popover, model.binding, model.variables, 'Popover', model.frame, id => model.created.filter(n => n.parentId === id));
        assert.deepEqual(out.problems, []);
        return out.files['Popover.tsx'] ?? out.files['Popover.jsx'];
    })();
    assert.match(jsx, /const \[open, setOpen\] = useState\(false\);/);
});

test('the Drawer is 400 wide, closes on its close icon and on Escape, and slides in from the right', () => {
    assert.equal(drawer.rootWidth, 400);
    assert.deepEqual(drawer.press, [{ slot: 'closer', dismiss: true }]);
    assert.deepEqual(drawer.dismissKey, { key: 'Escape', prop: 'closeOnEsc' });
    assert.equal(drawer.motion.enter.from.transform, 'translateX(100%)');
    const off = layers(drawer, { closable: false, footer: false });
    for (const gone of ['closer', 'close', 'footer', 'footerBox']) assert.ok(!off.includes(gone), gone);
    assert.deepEqual(drawer.slots.map(s => s.id), ['body', 'footerContent']);
});
