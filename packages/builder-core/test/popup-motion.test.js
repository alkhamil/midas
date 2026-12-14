// A popup box eases in as it is shown and out as it is hidden: a list or a flow box drops in, a placed box (Popover, Tooltip) zooms with the individual scale property, which leaves its
// transform and translate to the placement. Table Cell takes the hover of its row.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent, componentNameOf } from '../src/behavior-engine/codegen.js';
import { modelFor } from './helpers/box-template.js';

const cssOf = id => {
    const t = TEMPLATES.get(id), m = modelFor(t);
    const files = generateComponent(t, m.binding, m.variables, componentNameOf(t), m.frame, () => []).files;
    return Object.entries(files).filter(([n]) => n.endsWith('.css')).map(([, c]) => c).join('\n');
};

for (const [id, away] of [['antd-select', 'transform: translateY\\(-4px\\)'], ['antd-dropdown-menu', 'transform: translateY\\(-4px\\)'], ['antd-accordion-item', 'transform: translateY\\(-4px\\)'], ['antd-popover', 'scale: 0\\.9'], ['antd-tooltip', 'scale: 0\\.9']]) {
    test(`${id}: the popup box eases in and out over the Motion tokens, and is display none once it has left`, () => {
        const css = cssOf(id);
        assert.match(css, /transition: opacity var\(--motion-duration-base\) var\(--motion-easing-out\), transform [^;]*display var\(--motion-duration-base\) var\(--motion-easing-out\) allow-discrete;/);
        assert.match(css, new RegExp(`:not\\(\\[data-open\\]\\)[^{]*\\{ display: none; opacity: 0; ${away}`));
        assert.match(css, /@starting-style \{[^}]*\[data-open\][^{]*\{ opacity: 0;/);
    });
}

test('a Table Cell takes the hover fill while its row is hovered, with a colour transition', () => {
    const css = cssOf('antd-table-cell');
    assert.match(css, /:is\(\.antd-table-row:hover \*\)/);
    assert.match(css, /transition: background-color var\(--motion-duration-base\)/);
});
