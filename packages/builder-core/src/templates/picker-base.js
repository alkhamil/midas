import { presetRole } from './color-presets.js';
import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// The Date Picker and the Time Picker share one shape (the Select's): a trigger that shows the chosen value (or its placeholder) with an icon and, while Clearable is on, a clear
// button; under it the popup, an instance content slot the designer fills. Like the Select, the trigger opens the popup (a local `open` state, popup.js); the popup is drawn on the
// canvas always. Status (default | error) colours the trigger's border; Appearance is box (a full border, a radius, a fill) or underline (the bottom border alone); Size is the five
// Midas steps. Disabled and Read only do not open it. Ant Design structure only; the label and the hint are the FormItem's.

const ICON = { colour: 'fg-icon', disabledColour: 'fg-disabled', size: 'iconSize' };
const CLEAR = { colour: 'fg-icon', disabledColour: 'fg-disabled', size: 'iconSize', hoverColour: 'fg' };

/**
 * A picker's schema.
 * @param {{ id: string, name: string, placeholder: string, iconRole: string, iconLabel: string, accepts: string[], seed: string, contentName: string, contentDescription: string, max?: number }} spec
 * @returns {TemplateSchema}
 */
export function pickerSchema({ id, name, placeholder, iconRole, iconLabel, accepts, seed, contentName, contentDescription, max }) {
    return {
        id,
        name,
        primarySlot: 'triggerText',
        element: { tag: 'div', attrs: { role: 'combobox', 'data-date-field': '' }, disabledState: 'disabled', blockClickProps: [] },
        anatomy: [
            { id: 'trigger', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', fill: true },
            // The trigger's text: no prop, Play writes the chosen value into it and back to this text when it is cleared.
            { id: 'triggerText', kind: 'text', parent: 'trigger', typography: 'text', defaultText: placeholder, fill: true },
            // The clear button: an icon in a box of its own, there while Clearable is on; the press empties the picker.
            { id: 'clearBox', kind: 'frame', parent: 'trigger', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', managed: true, shownWhen: { prop: 'clearable', is: true } },
            { id: 'clear', kind: 'icon', parent: 'clearBox', optional: true, managed: true },
            { id: 'icon', kind: 'icon', parent: 'trigger', managed: true, alwaysVisible: true },
            { id: 'popupBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'start' },
        ],
        icons: [
            { slot: 'icon', component: 'icon', label: iconLabel, role: iconRole, tokens: ICON },
            { show: 'clearable', slot: 'clear', component: 'clearIcon', role: 'close', tokens: CLEAR },
        ],
        rootLayout: 'vertical',
        rootAlign: 'start',
        rootPrimaryAlign: 'start',
        rootWidth: 280,
        props: {
            size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
            appearance: { source: 'variable', collection: 'Appearance', modes: ['box', 'underline'], defaultMode: 'box', control: 'segmented' },
            status: { source: 'variable', collection: 'Status', modes: ['default', 'error'], defaultMode: 'default' },
            icon: { source: 'literal', type: 'iconComponent', default: null },
            clearable: { source: 'literal', type: 'boolean', default: true },
            clearIcon: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { prop: 'clearable', is: true }, remembered: true },
            disabled: { source: 'literal', type: 'boolean', default: false },
            // Read only keeps the value and does not open: the disabled look on the trigger (an inert state, as the Input's).
            readOnly: { source: 'literal', type: 'boolean', default: false },
        },
        slots: [
            {
                id: 'popupContent', name: contentName, description: contentDescription, holds: 'instance', accepts, onlyAccepts: true, min: 1, start: 1, showEmpty: true,
                layout: 'horizontal', box: 'popupBox', seed: [{ template: seed, follow: { size: 'size' } }], ...(max !== undefined ? { max } : {}),
            },
        ],
        tokens: {
            fromSize: ['paddingX', 'paddingY', 'borderWidth', 'textTypography', 'iconSize', 'gap', 'fg', 'fg-icon', 'fg-disabled'],
            // The look of the trigger: the box has a fill, a radius and all four sides; the underline only its bottom side.
            fromAppearance: ['bg', 'bg-disabled', 'radius', 'borderLeftWidth', 'borderTopWidth', 'borderRightWidth', 'borderBottomWidth'],
            fromStatus: ['trigger-border', 'border-open'],
        },
        tokenKinds: {
            paddingX: 'length', paddingY: 'length', borderWidth: 'length', textTypography: 'typography', iconSize: 'length', gap: 'length', radius: 'length',
            borderLeftWidth: 'length', borderTopWidth: 'length', borderRightWidth: 'length', borderBottomWidth: 'length',
            bg: 'color', 'bg-disabled': 'color', fg: 'color', 'fg-icon': 'color', 'fg-disabled': 'color', 'trigger-border': 'color', 'border-open': 'color',
        },
        tokenRoles: {
            paddingX: roleLadder(['padding-x-xs', 'padding-x-sm', 'button-padding-x-md', 'button-padding-x-lg', 'button-padding-x-xl']),
            paddingY: roleLadder(['padding-y-xs', 'padding-y-sm', 'gap-lg', 'gap-lg', 'gap-xl']),
            borderWidth: 'border-width',
            textTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-base', 'text-lg']),
            iconSize: roleLadder(['icon-xs', 'icon-sm', 'icon-md', 'icon-lg', 'icon-xl']),
            gap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
            fg: 'fg',
            'fg-icon': 'fg-secondary',
            'fg-disabled': 'fg-disabled',
            bg: { box: 'bg', underline: 'transparent' },
            'bg-disabled': { box: 'bg-disabled', underline: 'transparent' },
            radius: { box: 'radius', underline: 'radius-none' },
            borderLeftWidth: { box: 'border-width', underline: 'border-width-none' },
            borderTopWidth: { box: 'border-width', underline: 'border-width-none' },
            borderRightWidth: { box: 'border-width', underline: 'border-width-none' },
            borderBottomWidth: 'border-width',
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
            trigger: {
                fill: 'bg', stroke: 'trigger-border', strokeWidth: 'borderWidth', strokeLeftWidth: 'borderLeftWidth', strokeTopWidth: 'borderTopWidth', strokeRightWidth: 'borderRightWidth', strokeBottomWidth: 'borderBottomWidth',
                radius: 'radius', paddingX: 'paddingX', paddingY: 'paddingY', gap: 'gap',
            },
            triggerText: { fill: 'fg', typography: 'textTypography' },
            icon: { size: 'iconSize' },
            clear: { size: 'iconSize' },
        },
        // Play writes the chosen value into the trigger's text; the clear button empties it.
        dateField: { text: 'triggerText' },
        press: [{ slot: 'trigger', toggleState: 'open' }, { slot: 'clearBox', clear: true }],
        popups: [{ slot: 'popupContent', state: 'open' }],
        events: [],
    };
}
