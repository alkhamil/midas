import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Nav Item (antd Menu item): one row of a Menu, a label with an optional leading icon. Size sets the padding, the gap, the icon, the radius and the text
// style. Variant sets the colours: text (the quiet row, brand text and a subtle brand fill when active) or solid (white text, a brand fill on hover and when
// active: the row for a dark brand panel such as the side navbar). Active is the selected item: exclusive in its box (a click in Play, or the Behavior tab's Active, turns the others off) and drawn with the
// brand text and a subtle brand fill. Hover is the one preview state. Ant Design structure only: no sub menus, no badge, no collapsed look.

/** @type {TemplateSchema} */
export const NAV_ITEM = {
    id: 'antd-nav-item',
    name: 'Nav Item',
    primarySlot: 'label',
    sampleProps: { label: 'Nav item' },
    element: { tag: 'div', attrs: { role: 'menuitem' }, disabledState: 'disabled', blockClickProps: [] },
    anatomy: [
        { id: 'leading', kind: 'icon', optional: true, managed: true },
        { id: 'label', kind: 'text', fill: true, typography: 'label' },
    ],
    icons: [
        { show: 'hasIcon', slot: 'leading', component: 'icon', label: 'Icon', tokens: { colour: 'fg', disabledColour: 'fg-disabled', size: 'iconSize' } },
    ],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    props: {
        variant: { source: 'variable', collection: 'Variant', modes: ['text', 'solid'], defaultMode: 'text' },
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        label: { source: 'literal', type: 'string', default: 'Nav item', node: { key: 'label', field: 'text' } },
        hasIcon: { source: 'literal', type: 'boolean', default: false },
        icon: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { prop: 'hasIcon', is: true }, remembered: true },
        active: { source: 'literal', type: 'boolean', default: false },
        disabled: { source: 'literal', type: 'boolean', default: false },
    },
    tokens: {
        fromSize: ['paddingX', 'paddingY', 'gap', 'iconSize', 'radius', 'labelTypography'],
        fromVariant: ['bg', 'bg-hover', 'bg-active', 'fg', 'fg-active', 'fg-disabled'],
    },
    tokenKinds: {
        paddingX: 'length', paddingY: 'length', gap: 'length', iconSize: 'length', radius: 'length', labelTypography: 'typography',
        bg: 'color', 'bg-hover': 'color', 'bg-active': 'color', fg: 'color', 'fg-active': 'color', 'fg-disabled': 'color',
    },
    tokenRoles: {
        paddingX: spaceLadder([8, 12, 16, 16, 24]),
        paddingY: spaceLadder([4, 8, 8, 12, 12]),
        gap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
        iconSize: roleLadder(['icon-xs', 'icon-sm', 'icon-md', 'icon-lg', 'icon-xl']),
        radius: roleLadder(['radius-xs', 'radius-sm', 'radius', 'radius-lg', 'radius-xl']),
        labelTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-base', 'text-lg']),
        bg: 'transparent',
        'bg-hover': { text: 'bg-subtle', solid: 'brand', default: 'bg-subtle' },
        'bg-active': { text: 'preset-primary-subtle', solid: 'brand', default: 'preset-primary-subtle' },
        fg: { text: 'fg', solid: 'solid-text', default: 'fg' },
        'fg-active': { text: 'preset-primary-text', solid: 'solid-text', default: 'preset-primary-text' },
        'fg-disabled': 'fg-disabled',
    },
    // Active takes the brand text and fill; disabled is declared last, so it wins.
    persistentStates: {
        active: { prop: 'active', tokens: { bg: 'bg-active', fg: 'fg-active' } },
        disabled: { prop: 'disabled', tokens: { fg: 'fg-disabled' } },
    },
    previewStates: { hover: { bg: 'bg-hover' } },
    statePseudo: { active: '[data-active]', disabled: ':disabled', hover: ':hover' },
    toggle: { prop: 'active', once: true, exclusive: true, aria: 'selected' },
    cursor: [{ value: 'pointer' }],
    motion: { transitions: [{ key: 'root', props: ['background-color'], duration: 'var(--motion-duration-base)', timing: 'var(--motion-easing-out)' }] },
    parts: [],
    playOnly: [
        { id: 'hover', reason: 'pointer state; the canvas shows the rest state and the Preview panel shows hover' },
    ],
    display: {
        root: { fill: 'bg', paddingX: 'paddingX', paddingY: 'paddingY', gap: 'gap', radius: 'radius' },
        label: { fill: 'fg', typography: 'labelTypography' },
        leading: { size: 'iconSize' },
    },
    events: [],
};
