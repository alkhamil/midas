import { presetRole } from './color-presets.js';
import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Date Picker (Modula WDS date picker; antd DatePicker structure): a trigger that shows the chosen date (or the placeholder) with a calendar icon, and under it the popup: a
// Calendar (and, added by the designer, a Time Panel beside it). Like the Select, the trigger opens the popup (a local `open` state, popup.js: below or above, closed by an outside
// click or Escape); the popup is drawn on the canvas always. In Play a day picked in the calendar is written into the trigger's text and closes the popup; a range (the Calendar's
// own Range, with its Max days) is written as "start – end" once both ends are chosen (calendar-play.js); a Time Panel in the popup adds the time (time-play.js).
// Status (default | error) colours the trigger's border. Size is the five Midas steps. Disabled and Read only do not open it. Ant Design structure only; not built: the underline
// look, a clear button, Min and Max dates on the picker itself (they are the Calendar's), and the hint and label (they are the FormItem's).

/** @type {TemplateSchema} */
export const DATE_PICKER = {
    id: 'antd-date-picker',
    name: 'Date Picker',
    primarySlot: 'triggerText',
    element: { tag: 'div', attrs: { role: 'combobox', 'data-date-field': '' }, disabledState: 'disabled', blockClickProps: [] },
    anatomy: [
        { id: 'trigger', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', fill: true },
        // The trigger's text: no prop, Play writes the chosen date into it.
        { id: 'triggerText', kind: 'text', parent: 'trigger', typography: 'text', defaultText: 'Select date', fill: true },
        { id: 'icon', kind: 'icon', parent: 'trigger', managed: true, alwaysVisible: true },
        { id: 'popupBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'start' },
    ],
    icons: [
        { slot: 'icon', component: 'icon', label: 'Calendar icon', role: 'calendar', tokens: { colour: 'fg-icon', disabledColour: 'fg-disabled', size: 'iconSize' } },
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
        // Read only keeps the date and does not open: the disabled look on the trigger (an inert state, as the Input's).
        readOnly: { source: 'literal', type: 'boolean', default: false },
    },
    slots: [
        // The popup's content: a Calendar to start, and a Time Panel the designer may add beside it.
        {
            id: 'popupContent', name: 'Content', description: 'The calendar of the popup, and a time panel beside it', holds: 'instance', accepts: ['antd-calendar', 'antd-time-panel'], onlyAccepts: true, min: 1, start: 1, showEmpty: true,
            layout: 'horizontal', box: 'popupBox', seed: [{ template: 'antd-calendar', follow: { size: 'size' } }],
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
    // Read only and disabled draw the disabled look; read only is inert (not the disabled attribute), as the Input's.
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
    // Play writes the chosen date into the trigger's text.
    dateField: { text: 'triggerText' },
    press: [{ slot: 'trigger', toggleState: 'open' }],
    popups: [{ slot: 'popupContent', state: 'open' }],
    events: [],
};
