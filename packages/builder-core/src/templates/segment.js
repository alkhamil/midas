import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';
import { ICON_DEFS, ICON_DISPLAY, ICON_PROPS } from './icon-slots.js';
import { ICON_END, ICON_START } from './icon-slots.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Segment (Modula WDS segmented control item): one choice of a Segmented's track, a label with an optional icon. Selected is exclusive in its box (a click in Play, or the
// Behavior tab's Selected, turns the others off) and raises the segment on the page colour with the primary text. Size is the five Midas steps. Ant Design structure only.

/** @type {TemplateSchema} */
export const SEGMENT = {
    id: 'antd-segment',
    name: 'Segment',
    primarySlot: 'label',
    sampleProps: { label: 'Option' },
    element: { tag: 'div', attrs: { role: 'radio' }, disabledState: 'disabled', blockClickProps: [] },
    anatomy: [
        { ...ICON_START },
        { id: 'label', kind: 'text', optional: true, managed: true, typography: 'text', shownWhen: { prop: 'label', empty: false } },
        { ...ICON_END },
    ],
    icons: [...ICON_DEFS],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'center',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        label: { source: 'literal', type: 'string', default: 'Option', node: { key: 'label', field: 'text' } },
        ...ICON_PROPS,
        hasIcon: { source: 'literal', type: 'boolean', default: false },
        iconPlacement: { ...ICON_PROPS.iconPlacement, visibleIf: { prop: 'hasIcon', is: true } },
        // The track's full width makes each segment fill its share (the track copies it).
        fill: { source: 'literal', type: 'boolean', default: false, node: { key: 'root', field: 'widthSizing', values: { true: 'fill', false: 'hug' } } },
        selected: { source: 'literal', type: 'boolean', default: false },
        disabled: { source: 'literal', type: 'boolean', default: false },
    },
    tokens: {
        fromSize: ['textTypography', 'paddingX', 'paddingY', 'gap', 'radius', 'iconSize', 'bg', 'bg-selected', 'fg', 'fg-selected', 'fg-disabled'],
    },
    tokenKinds: {
        textTypography: 'typography', paddingX: 'length', paddingY: 'length', gap: 'length', radius: 'length', iconSize: 'length',
        bg: 'color', 'bg-selected': 'color', fg: 'color', 'fg-selected': 'color', 'fg-disabled': 'color',
    },
    // Modula: an unselected segment is quiet text on the track, the selected one is the page colour with the primary text.
    tokenRoles: {
        textTypography: roleLadder(['text-xs', 'text-sm', 'text-sm', 'text-base', 'text-lg']),
        paddingX: spaceLadder([8, 12, 16, 20, 24]),
        paddingY: spaceLadder([4, 6, 8, 10, 12]),
        gap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
        radius: roleLadder(['radius-xs', 'radius-sm', 'radius', 'radius-lg', 'radius-xl']),
        iconSize: roleLadder(['icon-xs', 'icon-sm', 'icon-md', 'icon-lg', 'icon-xl']),
        bg: 'transparent',
        'bg-selected': 'bg',
        fg: 'fg-secondary',
        'fg-selected': 'fg',
        'fg-disabled': 'fg-disabled',
    },
    // Disabled is declared last, so it wins over selected.
    persistentStates: {
        selected: { prop: 'selected', tokens: { bg: 'bg-selected', fg: 'fg-selected' } },
        disabled: { prop: 'disabled', tokens: { fg: 'fg-disabled' } },
    },
    previewStates: {},
    statePseudo: { selected: '[data-selected]', disabled: ':disabled' },
    // A click selects this segment and deselects the others in its box.
    // glideFill: the raised fill travels from the segment it left to the one clicked (Play only).
    toggle: { prop: 'selected', once: true, exclusive: true, glideFill: true },
    cursor: [{ value: 'pointer' }],
    parts: [],
    playOnly: [],
    display: {
        root: { fill: 'bg', radius: 'radius', paddingX: 'paddingX', paddingY: 'paddingY', gap: 'gap' },
        label: { fill: 'fg', typography: 'textTypography' },
        ...ICON_DISPLAY,
    },
    events: [],
};
