import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Tooltip (Modula WDS tooltip; antd Tooltip structure): a brand bubble with an optional leading icon and a short text. Size is the five Midas steps (padding, gap, icon,
// typography). The leading icon is a layer made while its prop is on. Showing it on hover or focus, its placement (side, corner, auto) and its arrow are not built:
// the engine has no hover-opened popup yet, so the bubble is the Prototype's overlay content, as the Dialog is.

/** The leading icon takes the bubble's text colour. */
const LEADING_TOKENS = { colour: 'fg', disabledColour: 'fg', size: 'iconSize' };

/** @type {TemplateSchema} */
export const TOOLTIP = {
    id: 'antd-tooltip',
    name: 'Tooltip',
    primarySlot: 'label',
    sampleProps: { label: 'Helpful contextual information.' },
    // A hint: the tooltip role, no disabled state.
    element: { tag: 'div', attrs: { role: 'tooltip' }, blockClickProps: [] },
    anatomy: [
        { id: 'leading', kind: 'icon', optional: true, managed: true },
        { id: 'label', name: 'Text', kind: 'text', optional: true, managed: true, typography: 'label', shownWhen: { prop: 'label', empty: false } },
    ],
    icons: [
        { show: 'hasLeading', slot: 'leading', component: 'leadingIcon', role: 'default', tokens: LEADING_TOKENS },
    ],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        label: { source: 'literal', type: 'string', default: 'Helpful contextual information.', node: { key: 'label', field: 'text' } },
        hasLeading: { source: 'literal', type: 'boolean', default: false },
        leadingIcon: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { prop: 'hasLeading', is: true }, remembered: true },
    },
    tokens: {
        fromSize: ['bg', 'fg', 'paddingX', 'paddingY', 'gap', 'radius', 'iconSize', 'labelTypography'],
    },
    tokenKinds: {
        bg: 'color', fg: 'color',
        paddingX: 'length', paddingY: 'length', gap: 'length', radius: 'length', iconSize: 'length',
        labelTypography: 'typography',
    },
    // Modula: brand background, on-brand text, padding 12 x 8, gap 8, radius 8. The ladder keeps md at those values.
    tokenRoles: {
        bg: 'brand',
        fg: 'bg',
        paddingX: spaceLadder([8, 10, 12, 14, 16]),
        paddingY: spaceLadder([4, 6, 8, 10, 12]),
        gap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap', 'gap-lg']),
        radius: roleLadder(['radius-xs', 'radius-sm', 'radius', 'radius-lg', 'radius-xl']),
        iconSize: roleLadder(['icon-xs', 'icon-sm', 'icon-md', 'icon-lg', 'icon-xl']),
        labelTypography: roleLadder(['text-xs', 'text-sm', 'text-sm', 'text-base', 'text-lg']),
    },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: {
        root: { fill: 'bg', radius: 'radius', paddingX: 'paddingX', paddingY: 'paddingY', gap: 'gap' },
        label: { fill: 'fg', typography: 'labelTypography' },
        leading: { size: 'iconSize' },
    },
    events: [],
};
