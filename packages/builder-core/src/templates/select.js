import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Select (antd Select, single): a trigger that shows the selected option's text, with a chevron, and under it the list of Select Option instances.
// The list is always drawn on the canvas (no open or close state, no overlay): a dropdown waits for the Prototype overlay (docs/list-pattern.md).
// The selected option is the one that is active (exclusive in the list); the trigger's text is that option's label, written by the sync (`mirror`) and,
// in Play, on each click. Size is the one variable dimension. Ant Design structure only.

/** @type {TemplateSchema} */
export const SELECT = {
    id: 'antd-select',
    name: 'Select',
    primarySlot: 'triggerText',
    element: { tag: 'div', attrs: { role: 'listbox' }, disabledState: 'disabled', blockClickProps: [] },
    anatomy: [
        { id: 'trigger', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', fill: true },
        // The trigger's text: no prop, the sync writes the selected option's label into it (see the slot's mirror).
        { id: 'triggerText', kind: 'text', parent: 'trigger', typography: 'text', defaultText: 'Option', fill: true },
        { id: 'chevron', kind: 'icon', parent: 'trigger', managed: true, alwaysVisible: true },
        { id: 'optionsBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true },
    ],
    icons: [
        { slot: 'chevron', component: 'chevronIcon', label: 'Chevron icon', role: 'chevronDown', tokens: { colour: 'fg', disabledColour: 'fg-disabled', size: 'iconSize' } },
    ],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    rootWidth: 240,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        chevronIcon: { source: 'literal', type: 'iconComponent', default: null },
        disabled: { source: 'literal', type: 'boolean', default: false },
    },
    slots: [
        // The options: Select Option instances only. A new Select starts with two, the first selected; the Plus row adds one.
        {
            id: 'options', name: 'Option', description: 'The options of the list', holds: 'instance', accepts: ['antd-select-option'], onlyAccepts: true, min: 2, start: 2, showEmpty: true,
            layout: 'vertical', box: 'optionsBox', seed: [{ template: 'antd-select-option', props: { label: 'Option' }, follow: { size: 'size' } }],
            selected: 'active', mirror: 'triggerText',
        },
    ],
    tokens: {
        fromSize: ['radius', 'paddingX', 'paddingY', 'borderWidth', 'textTypography', 'iconSize', 'gap', 'bg', 'fg', 'fg-disabled', 'border'],
    },
    tokenKinds: {
        radius: 'length', paddingX: 'length', paddingY: 'length', borderWidth: 'length', textTypography: 'typography', iconSize: 'length', gap: 'length',
        bg: 'color', fg: 'color', 'fg-disabled': 'color', border: 'color',
    },
    tokenRoles: {
        radius: roleLadder(['radius-xs', 'radius-sm', 'radius', 'radius-lg', 'radius-xl']),
        paddingX: roleLadder(['padding-x-xs', 'padding-x-sm', 'button-padding-x-md', 'button-padding-x-lg', 'button-padding-x-xl']),
        paddingY: roleLadder(['padding-y-xs', 'padding-y-sm', 'gap-lg', 'gap-lg', 'gap-xl']),
        borderWidth: 'border-width',
        textTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-base', 'text-lg']),
        iconSize: roleLadder(['icon-xs', 'icon-sm', 'icon-md', 'icon-lg', 'icon-xl']),
        gap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
        bg: 'bg',
        fg: 'fg',
        'fg-disabled': 'fg-disabled',
        border: 'border',
    },
    persistentStates: {
        disabled: { prop: 'disabled', tokens: { fg: 'fg-disabled' } },
    },
    previewStates: {},
    statePseudo: { disabled: ':disabled' },
    parts: [],
    playOnly: [],
    display: {
        root: { gap: 'gap' },
        trigger: { fill: 'bg', stroke: 'border', strokeWidth: 'borderWidth', radius: 'radius', paddingX: 'paddingX', paddingY: 'paddingY', gap: 'gap' },
        triggerText: { fill: 'fg', typography: 'textTypography' },
        chevron: { size: 'iconSize' },
        optionsBox: { fill: 'bg', stroke: 'border', strokeWidth: 'borderWidth', radius: 'radius' },
    },
    events: [],
};
