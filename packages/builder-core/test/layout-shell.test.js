// Layout (antd Layout): a shell of four slots, each taking its own template (Header, Menu, Content, Footer). Content lays its children on the 12 column grid.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { templateDependencies } from '../src/behavior-engine/design-system.js';
import { modelFor } from './helpers/box-template.js';

const get = id => TEMPLATES.get(id);
const exportOf = (template, name) => {
    const model = modelFor(template);
    return generateComponent(template, model.binding, model.variables, name, model.frame, id => model.created.filter(n => n.parentId === id)).files;
};

test('the four schemas are valid and the Layout has no variable of its own', () => {
    for (const id of ['antd-layout', 'antd-header', 'antd-content', 'antd-footer']) assert.deepEqual(validateTemplateSchema(get(id)), [], id);
    assert.deepEqual(Object.values(get('antd-layout').props).filter(p => p.source === 'variable'), []);
    assert.deepEqual(get('antd-layout').tokens, {});
});

test('each slot of the Layout takes its own template only, and starts with it', () => {
    const slots = Object.fromEntries(get('antd-layout').slots.map(s => [s.id, s]));
    assert.deepEqual(Object.fromEntries(Object.entries(slots).map(([id, s]) => [id, s.accepts])), { header: ['antd-header'], sider: ['antd-menu'], content: ['antd-content'], footer: ['antd-footer'] });
    for (const s of Object.values(slots)) {
        assert.equal(s.onlyAccepts, true);
        assert.equal(s.max, 1);
        assert.equal(s.seedOnCreate, true);
        assert.deepEqual(s.seed, [{ template: s.accepts[0] }]);
    }
    assert.deepEqual(templateDependencies(get('antd-layout'), [...TEMPLATES.values()]).sort(), ['antd-content', 'antd-footer', 'antd-header', 'antd-menu']);
});

test('the header, the sider and the footer are shown by a switch, all on to start; the content is always there', () => {
    const layout = get('antd-layout');
    assert.deepEqual(['hasHeader', 'hasSider', 'hasFooter'].map(p => layout.props[p].default), [true, true, true]);
    const shown = id => layout.anatomy.find(s => s.id === id).shownWhen?.prop;
    assert.deepEqual(['headerBox', 'siderBox', 'footerBox', 'mainBox'].map(shown), ['hasHeader', 'hasSider', 'hasFooter', undefined]);
});

test('the Content is a grid of equal columns: its box is a grid frame and its export says so', () => {
    assert.equal(get('antd-content').anatomy[0].layout, 'grid');
    const css = exportOf(get('antd-content'), 'Content')['Content.css'];
    assert.match(css, /display: grid;/);
    assert.match(css, /grid-template-columns: repeat\(12, minmax\(0, 1fr\)\);/);
});

test('the Header and the Footer are bars with their own border side, and export as header and footer elements', () => {
    assert.equal(get('antd-header').anatomy[0].strokeSides, 'bottom');
    assert.equal(get('antd-footer').anatomy[0].strokeSides, 'top');
    assert.match(exportOf(get('antd-header'), 'Header')['Header.jsx'] ?? exportOf(get('antd-header'), 'Header')['Header.tsx'], /<header/);
    assert.match(exportOf(get('antd-footer'), 'Footer')['Footer.jsx'] ?? exportOf(get('antd-footer'), 'Footer')['Footer.tsx'], /<footer/);
});
