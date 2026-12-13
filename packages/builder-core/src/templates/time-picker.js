import { presetRole } from './color-presets.js';
import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Time Picker (Modula WDS time picker): a trigger that shows the chosen time (or the placeholder) with a clock icon, and under it the popup: a Time Panel. The trigger opens the popup
// as the Date Picker's does; in Play a number picked in a column writes `HH:mm:ss` into the trigger's text, Now picks the current time and OK closes the popup (time-play.js).
// Status, Size, Disabled and Read only are the Date Picker's. Not built: the underline look, a clear button, and the hint and label (the FormItem's).

/** @type {TemplateSchema} */
export const TIME_PICKER = {
    id: 'antd-time-picker',
    name: 'Time Picker',
    primarySlot: 'triggerText',
    element: { tag: 'div', attrs: { role: 'combobox', 'data-date-field': '' }, disabledState: 'disabled', blockClickProps: [] },
    anatomy: [
        { id: 'trigger', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', fill: true },
        { id: 'triggerText', kind: 'text', parent: 'trigger', typography: 'text', defaultText: 'Select time', fill: true },
        { id: 'icon', kind: 'icon', parent: 'trigger', managed: true, alwaysVisible: true },
        { id: 'popupBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'start' },
    ],
    icons: [
        { slot: 'icon', component: 'icon', label: 'Clock icon', role: 'clock', tokens: { colour: 'fg-icon', disabledColour: 'fg-disabled', size: 'iconSize' } },
    ],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    rootWidth: 280,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        status: { source: 'variable', collection: 'Status', modes: ['default', 'error'], defaultMode: 'default' },
        icon: { source: 'literal', type: 'iconComponent', default: null },
        disabled: { source: 'literal', type: 'boolean', default: false },
        readOnly: { source: 'literal', type: 'boolean', default: false },
    },
    slots: [
        {
            id: 'popupContent', name: 'Content', description: 'The time panel of the popup', holds: 'instance', accepts: ['antd-time-panel'], onlyAccepts: true, min: 1, max: 1, start: 1, showEmpty: true,
            layout: 'horizontal', box: 'popupBox', seed: [{ template: 'antd-time-panel', follow: { size: 'size' } }],
        },
    ],
    tokens: {
        fromSize: ['radius', 'paddingX', 'paddingY', 'borderWidth', 'textTypography', 'iconSize', 'gap', 'bg', 'fg', 'fg-icon', 'fg-disabled', 'bg-disabled'],
        fromStatus: ['trigger-border', 'border-open'],
    },
    tokenKinds: {
        radius: 'length', paddingX: 'length', paddingY: 'length', borderWidth: 'length', textTypography: 'typography', iconSize: 'length', gap: 'length',
        bg: 'color', fg: 'color', 'fg-icon': 'color', 'fg-disabled': 'color', 'bg-disabled': 'color', 'trigger-border': 'color', 'border-open': 'color',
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
        'fg-icon': 'fg-secondary',
        'fg-disabled': 'fg-disabled',
        'bg-disabled': 'bg-disabled',
        'trigger-border': { default: 'border', error: 'error' },
        'border-open': { default: presetRole('primary', 'solid'), error: 'error' },
    },
    persistentStates: {
        disabled: { prop: 'disabled', tokens: { fg: 'fg-disabled', bg: 'bg-disabled' } },
        readOnly: { prop: 'readOnly', as: 'disabled', inert: true, tokens: { bg: 'bg-disabled' } },
    },
    previewStates: { open: { 'trigger-border': 'border-open' }, focus: { 'trigger-border': 'border-open' } },
    studioPreviews: ['open'],
    statePseudo: { disabled: ':disabled', readOnly: '[readonly]', open: '[data-open]', focus: ':has(:focus-visible)' },
    parts: [],
    playOnly: [],
    display: {
        root: { gap: 'gap' },
        trigger: { fill: 'bg', stroke: 'trigger-border', strokeWidth: 'borderWidth', radius: 'radius', paddingX: 'paddingX', paddingY: 'paddingY', gap: 'gap' },
        triggerText: { fill: 'fg', typography: 'textTypography' },
        icon: { size: 'iconSize' },
    },
    dateField: { text: 'triggerText' },
    press: [{ slot: 'trigger', toggleState: 'open' }],
    popups: [{ slot: 'popupContent', state: 'open' }],
    events: [],
};
