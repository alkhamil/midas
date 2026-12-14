import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Select Option (one option of a Select's list): a row as high as the cell and as wide as its list, holding its label. The selected option (active) takes the selected fill and text;
// an exclusive toggle, so a click in Play, or turning it on in the Behavior tab, turns the others off in the same box. Size is the one variable dimension.
// Ant Design structure only (components/select option).

/** @type {TemplateSchema} */
export const SELECT_OPTION = {
    id: 'antd-select-option',
    name: 'Select Option',
    primarySlot: 'label',
    sampleProps: { label: 'Option' },
    element: { tag: 'div', attrs: { role: 'option' }, disabledState: 'disabled', blockClickProps: [] },
    anatomy: [
        { id: 'label', kind: 'text', optional: true, managed: true, typography: 'option', shownWhen: { prop: 'label', empty: false } },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        label: { source: 'literal', type: 'string', default: 'Option', node: { key: 'label', field: 'text' } },
        active: { source: 'literal', type: 'boolean', default: false },
        disabled: { source: 'literal', type: 'boolean', default: false },
    },
    tokens: {
        fromSize: ['cell', 'paddingX', 'radius', 'optionTypography', 'bg', 'bg-hover', 'bg-selected', 'fg', 'fg-selected', 'fg-disabled'],
    },
    tokenKinds: { cell: 'length', paddingX: 'length', radius: 'length', optionTypography: 'typography', bg: 'color', 'bg-hover': 'color', 'bg-selected': 'color', fg: 'color', 'fg-selected': 'color', 'fg-disabled': 'color' },
    tokenRoles: {
        cell: roleLadder(['height-xs', 'height-sm', 'height', 'height-lg', 'height-xl']),
        paddingX: roleLadder(['padding-x-xs', 'padding-x-sm', 'button-padding-x-md', 'button-padding-x-lg', 'button-padding-x-xl']),
        radius: roleLadder(['radius-xs', 'radius-sm', 'radius', 'radius-lg', 'radius-xl']),
        optionTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-base', 'text-lg']),
        bg: 'transparent',
        'bg-hover': 'bg-subtle',
        'bg-selected': 'preset-primary-subtle',
        fg: 'fg',
        'fg-selected': 'preset-primary-text',
        'fg-disabled': 'fg-disabled',
    },
    // The selected option: its own fill and text. Disabled dims the text and takes no click.
    persistentStates: {
        active: { prop: 'active', tokens: { bg: 'bg-selected', fg: 'fg-selected' } },
        disabled: { prop: 'disabled', tokens: { fg: 'fg-disabled' } },
    },
    previewStates: {
        hover: { bg: 'bg-hover' },
        // Keyboard focus (:focus-visible) shows the option as hovered: the arrows move the focus through the list.
        focus: { bg: 'bg-hover' },
    },
    statePseudo: { active: '[data-active]', disabled: ':disabled', hover: ':hover', focus: ':focus-visible' },
    // Exclusive within its box: a click selects this option and clears the others (the Select's list).
    toggle: { prop: 'active', once: true, exclusive: true, aria: 'selected' },
    parts: [],
    playOnly: [
        { id: 'hover', reason: 'pointer state; the canvas shows the rest state and the Preview panel shows hover' },
    ],
    display: {
        // The option's height is the Size cell; its width fills the list (a bound width would fix it, so none is mapped).
        root: { height: 'cell', radius: 'radius', fill: 'bg', paddingX: 'paddingX' },
        label: { fill: 'fg', typography: 'optionTypography' },
    },
    events: [],
};
