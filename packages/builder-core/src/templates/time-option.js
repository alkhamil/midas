import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Time Option (Modula WDS time picker item): one number of a Time Panel's column (an hour, a minute or a second), 00 to 23 or 00 to 59. Selected is exclusive in its column
// (the subtle brand fill with the brand text); the Time Panel's columns label their options by place (numbered boxes). Size is the five Midas steps.

/** @type {TemplateSchema} */
export const TIME_OPTION = {
    id: 'antd-time-option',
    name: 'Time Option',
    primarySlot: 'label',
    sampleProps: { label: '00' },
    element: { tag: 'div', attrs: { role: 'option', 'data-time-option': '' }, disabledState: 'disabled', blockClickProps: [] },
    anatomy: [
        { id: 'label', kind: 'text', optional: true, managed: true, typography: 'text', fill: true, align: 'center', shownWhen: { prop: 'label', empty: false } },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'center',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        label: { source: 'literal', type: 'string', default: '00', node: { key: 'label', field: 'text' } },
        // The number as the field shows it, written by the column that numbers its options.
        value: { source: 'literal', type: 'string', default: '00', dataAttr: true },
        selected: { source: 'literal', type: 'boolean', default: false },
        disabled: { source: 'literal', type: 'boolean', default: false },
    },
    tokens: { fromSize: ['textTypography', 'height', 'paddingX', 'radius', 'bg', 'bg-hover', 'bg-selected', 'fg', 'fg-selected', 'fg-disabled'] },
    tokenKinds: { textTypography: 'typography', height: 'length', paddingX: 'length', radius: 'length', bg: 'color', 'bg-hover': 'color', 'bg-selected': 'color', fg: 'color', 'fg-selected': 'color', 'fg-disabled': 'color' },
    tokenRoles: {
        textTypography: roleLadder(['text-xs', 'text-sm', 'text-sm', 'text-base', 'text-lg']),
        height: spaceLadder([24, 32, 40, 40, 56]),
        paddingX: spaceLadder([8, 12, 16, 20, 24]),
        radius: roleLadder(['radius-xs', 'radius-sm', 'radius', 'radius-lg', 'radius-xl']),
        bg: 'transparent',
        'bg-hover': 'brand-bg',
        'bg-selected': 'brand-bg',
        fg: 'fg',
        'fg-selected': 'brand',
        'fg-disabled': 'fg-disabled',
    },
    persistentStates: {
        selected: { prop: 'selected', tokens: { bg: 'bg-selected', fg: 'fg-selected' } },
        disabled: { prop: 'disabled', tokens: { fg: 'fg-disabled' } },
    },
    previewStates: { hover: { bg: 'bg-hover' } },
    statePseudo: { selected: '[data-selected]', disabled: ':disabled', hover: ':hover' },
    toggle: { prop: 'selected', once: true, exclusive: true },
    cursor: [{ value: 'pointer' }],
    parts: [],
    playOnly: [{ id: 'hover', reason: 'pointer state; the canvas shows the rest state and the Preview panel shows hover' }],
    display: {
        root: { fill: 'bg', radius: 'radius', paddingX: 'paddingX', height: 'height' },
        label: { fill: 'fg', typography: 'textTypography' },
    },
    events: [],
};
