// Menu (antd Menu, vertical) and Nav Item: a column of nav items, one active at a time. The Menu's slot takes nav items only and starts with three;
// the item's Active is exclusive in its box and draws the brand text and fill; Size is the five Midas steps.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { templateDependencies } from '../src/behavior-engine/design-system.js';
import { modelFor } from './helpers/box-template.js';

const menu = TEMPLATES.get('antd-menu');
const item = TEMPLATES.get('antd-nav-item');
const exportOf = (template, name) => {
    const model = modelFor(template);
    return generateComponent(template, model.binding, model.variables, name, model.frame, id => model.created.filter(n => n.parentId === id)).files;
};

test('both schemas are valid; the Menu holds nav items only, three to start, the first active', () => {
    assert.deepEqual(validateTemplateSchema(menu), []);
    assert.deepEqual(validateTemplateSchema(item), []);
    const slot = menu.slots[0];
    assert.deepEqual(slot.accepts, ['antd-nav-item']);
    assert.equal(slot.onlyAccepts, true);
    assert.equal(slot.start, 3);
    assert.equal(slot.selected, 'active');
    assert.deepEqual(templateDependencies(menu, [...TEMPLATES.values()]), ['antd-nav-item']);
});

test('a nav item takes the brand text and fill while active, is exclusive in its box, and disabled wins', () => {
    assert.deepEqual(item.persistentStates.active.tokens, { bg: 'bg-active', fg: 'fg-active' });
    assert.deepEqual(Object.keys(item.persistentStates), ['active', 'disabled']);
    assert.deepEqual(item.toggle, { prop: 'active', once: true, exclusive: true, aria: 'selected' });
    // Variant sets the colours: text is the quiet row, solid is the brand-filled row for a dark panel (white text, brand fill on hover and when active).
    assert.deepEqual(item.props.variant.modes, ['text', 'solid']);
    assert.equal(item.tokenRoles['fg-active'].text, 'preset-primary-text');
    assert.equal(item.tokenRoles['bg-active'].text, 'preset-primary-subtle');
    assert.equal(item.tokenRoles['fg-active'].solid, 'solid-text');
    assert.equal(item.tokenRoles['bg-active'].solid, 'brand');
    assert.equal(item.tokenRoles['bg-hover'].solid, 'brand');
    assert.ok(item.tokens.fromVariant.includes('bg-active') && !item.tokens.fromSize.includes('bg-active'));
});

test('the nav item export is a menuitem whose active look and fade read the Motion tokens', () => {
    const files = exportOf(item, 'NavItem');
    const jsx = files['NavItem.jsx'] ?? files['NavItem.tsx'];
    assert.match(jsx, /role="menuitem"/);
    assert.match(files['NavItem.css'], /\.antd-nav-item\[data-variant="[^"]+"\]\[data-size="[^"]+"\]\[data-active\]:not\(\[aria-disabled="true"\]\) \{\n  --antd-nav-item-bg: #[0-9a-f]+;/);
    assert.match(files['NavItem.css'], /transition: background-color var\(--motion-duration-base\) var\(--motion-easing-out\)/);
});

test('the menu export is a nav with the menu role', () => {
    const files = exportOf(menu, 'Menu');
    assert.match(files['Menu.jsx'] ?? files['Menu.tsx'], /role="menu"/);
});
