import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Tree Node (Modula WDS tree): one row of a flat tree, a chevron (while it has children) and a label. Level (l1 to l4) indents the row. Selected is exclusive in its box
// (a click in Play, or the Behavior tab's Selected). Size is the five Midas steps. Rows do not fold: a node's descendants are the rows under it. Ant Design structure only.

const LEVELS = ['l1', 'l2', 'l3', 'l4'];

/** @type {TemplateSchema} */
export const TREE_NODE = {
    id: 'antd-tree-node',
    name: 'Tree Node',
    primarySlot: 'label',
    sampleProps: { label: 'Node' },
    element: { tag: 'li', attrs: { role: 'treeitem' }, disabledState: 'disabled', blockClickProps: [] },
    anatomy: [
        { id: 'chevron', kind: 'glyph', glyph: 'chevronDown', optional: true, managed: true, shownWhen: { prop: 'hasChildren', is: true } },
        { id: 'label', kind: 'text', optional: true, managed: true, typography: 'text', shownWhen: { prop: 'label', empty: false } },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        level: { source: 'variable', collection: 'Level', modes: LEVELS, defaultMode: 'l1' },
        label: { source: 'literal', type: 'string', default: 'Node', node: { key: 'label', field: 'text' } },
        hasChildren: { source: 'literal', type: 'boolean', default: false },
        selected: { source: 'literal', type: 'boolean', default: false },
        disabled: { source: 'literal', type: 'boolean', default: false },
    },
    tokens: {
        fromSize: ['textTypography', 'paddingX', 'paddingY', 'gap', 'radius', 'chevronSize', 'bg', 'bg-selected', 'fg', 'fg-selected', 'fg-disabled'],
        fromLevel: ['indent'],
    },
    tokenKinds: {
        textTypography: 'typography', paddingX: 'length', paddingY: 'length', gap: 'length', radius: 'length', chevronSize: 'length', indent: 'length',
        bg: 'color', 'bg-selected': 'color', fg: 'color', 'fg-selected': 'color', 'fg-disabled': 'color',
    },
    tokenRoles: {
        textTypography: roleLadder(['text-xs', 'text-sm', 'text-sm', 'text-base', 'text-lg']),
        paddingX: spaceLadder([4, 6, 8, 10, 12]),
        paddingY: spaceLadder([2, 4, 4, 6, 8]),
        gap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
        radius: roleLadder(['radius-xs', 'radius-sm', 'radius', 'radius-lg', 'radius-xl']),
        chevronSize: roleLadder(['icon-xs', 'icon-xs', 'icon-sm', 'icon-md', 'icon-lg']),
        indent: { l1: 'space-8', l2: 'space-24', l3: 'space-40', l4: 'space-56', default: 'space-8' },
        bg: 'transparent',
        'bg-selected': 'bg-subtle',
        fg: 'fg',
        'fg-selected': 'brand',
        'fg-disabled': 'fg-disabled',
    },
    // Disabled is declared last, so it wins over selected.
    persistentStates: {
        hasChildren: { prop: 'hasChildren', tokens: {}, marker: true },
        selected: { prop: 'selected', tokens: { bg: 'bg-selected', fg: 'fg-selected' } },
        disabled: { prop: 'disabled', tokens: { fg: 'fg-disabled' } },
    },
    previewStates: {},
    statePseudo: { hasChildren: '[data-has-children]', selected: '[data-selected]', disabled: ':disabled' },
    toggle: { prop: 'selected', once: true, exclusive: true },
    cursor: [{ value: 'pointer' }],
    parts: [],
    playOnly: [],
    display: {
        root: { fill: 'bg', radius: 'radius', paddingX: 'paddingX', paddingStart: 'indent', paddingY: 'paddingY', gap: 'gap' },
        chevron: { fill: 'fg', size: 'chevronSize' },
        label: { fill: 'fg', typography: 'textTypography' },
    },
    events: [],
};
