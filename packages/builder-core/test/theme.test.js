// The theme: Semantic's modes (Light | Dark). A stylesheet made for Play carries, per extra mode, the values that differ from the first mode on the root that says
// its mode (`data-theme`); the export's is not themed. A theme mode a caller names by collection id is read by the token resolver.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { resolveTokens, THEME_COLLECTION } from '../src/behavior-engine/tokens.js';
import { modelFor } from './helpers/box-template.js';

const item = TEMPLATES.get('antd-nav-item');
const cssOf = (model, options) => generateComponent(item, model.binding, model.variables, 'NavItem', model.frame, id => model.created.filter(n => n.parentId === id), options).files['NavItem.css'];

test('a token reads the theme mode named by the collection id, else the collection\'s first mode', () => {
    const model = modelFor(item);
    const theme = model.variables.collections.find(c => c.name === THEME_COLLECTION);
    const modes = Object.fromEntries(Object.entries(model.binding.variables).map(([prop, id]) => [prop, model.variables.collections.find(c => c.id === id).modes[0].id]));
    const light = resolveTokens(item, model.binding, modes, model.variables).vars;
    const dark = resolveTokens(item, model.binding, { ...modes, [theme.id]: theme.modes.find(m => m.name === 'Dark').id }, model.variables).vars;
    assert.notDeepEqual(dark, light, 'the Dark mode changes a colour');
    assert.deepEqual(resolveTokens(item, model.binding, { ...modes, [theme.id]: theme.modes.find(m => m.name === 'Light').id }, model.variables).vars, light);
});

test('Play\'s stylesheet adds the Dark values on [data-theme]; the export\'s has none', () => {
    const model = modelFor(item);
    const dark = model.variables.collections.find(c => c.name === THEME_COLLECTION).modes.find(m => m.name === 'Dark').id;
    const css = cssOf(model, { themes: true });
    const rule = new RegExp(`\\.antd-nav-item\\[data-variant="[^"]+"\\]\\[data-size="[^"]+"\\]\\[data-theme="${dark}"\\] \\{\\n(  --[a-z-]+: [^;]+;\\n)+\\}`);
    assert.match(css, rule, 'a base rule with only the values that differ');
    assert.doesNotMatch(cssOf(model, {}), /data-theme/, 'the export is not themed');
    assert.doesNotMatch(cssOf(model), /data-theme/);
});
