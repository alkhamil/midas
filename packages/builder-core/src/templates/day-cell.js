import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Day Cell (Modula WDS calendar cell): one cell of a Calendar's grid, a day (or a month, or a year) as a round cell with its label. Selected is a brand circle with the page
// colour's text; In range is the subtle fill between a range's two ends; Today is a brand ring; Outside (a day of the neighbouring month) and Disabled (out of the allowed range) are muted, and a disabled cell ignores the click.
// Selecting is exclusive in its grid. The Calendar writes each cell's label, ISO value and flags from the date it shows (calendar-grid.js). Size is the five Midas steps.

/** @type {TemplateSchema} */
export const DAY_CELL = {
    id: 'antd-day-cell',
    name: 'Day Cell',
    primarySlot: 'label',
    sampleProps: { label: '1' },
    element: { tag: 'div', attrs: { role: 'gridcell', 'data-cal-cell': '' }, disabledState: 'disabled', blockClickProps: [] },
    anatomy: [
        { id: 'label', kind: 'text', optional: true, managed: true, typography: 'text', shownWhen: { prop: 'label', empty: false } },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'center',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        label: { source: 'literal', type: 'string', default: '1', node: { key: 'label', field: 'text' } },
        // The date this cell stands for (an ISO text), written by the Calendar: Play reads it for the field of a Date Picker.
        value: { source: 'literal', type: 'string', default: '', dataAttr: true },
        selected: { source: 'literal', type: 'boolean', default: false },
        today: { source: 'literal', type: 'boolean', default: false },
        // The cell the keyboard has reached (Play): the ring.
        focused: { source: 'literal', type: 'boolean', default: false },
        // Between the two ends of a range: the subtle brand fill.
        inRange: { source: 'literal', type: 'boolean', default: false },
        outside: { source: 'literal', type: 'boolean', default: false },
        disabled: { source: 'literal', type: 'boolean', default: false },
    },
    tokens: {
        fromSize: ['textTypography', 'cellSize', 'borderWidth', 'bg', 'bg-hover', 'bg-selected', 'bg-range', 'border', 'border-today', 'fg', 'fg-selected', 'fg-outside', 'fg-disabled'],
    },
    tokenKinds: {
        textTypography: 'typography', cellSize: 'length', borderWidth: 'length',
        bg: 'color', 'bg-hover': 'color', 'bg-selected': 'color', 'bg-range': 'color', border: 'color', 'border-today': 'color', fg: 'color', 'fg-selected': 'color', 'fg-outside': 'color', 'fg-disabled': 'color',
    },
    // Modula: 40 at md, a brand circle for the chosen day, a focus-coloured ring for today.
    tokenRoles: {
        textTypography: roleLadder(['text-xs', 'text-sm', 'text-sm', 'text-base', 'text-lg']),
        cellSize: spaceLadder([24, 32, 40, 56, 64]),
        borderWidth: 'border-width',
        bg: 'transparent',
        'bg-hover': 'brand-bg',
        'bg-selected': 'brand',
        'bg-range': 'brand-bg',
        border: 'transparent',
        'border-today': 'brand',
        fg: 'fg',
        'fg-selected': 'bg',
        'fg-outside': 'fg-disabled',
        'fg-disabled': 'fg-disabled',
    },
    // Later states win: today draws its ring, outside mutes the text, selected is the brand circle, disabled mutes over all.
    persistentStates: {
        today: { prop: 'today', tokens: { border: 'border-today' } },
        focused: { prop: 'focused', tokens: { border: 'border-today' } },
        inRange: { prop: 'inRange', tokens: { bg: 'bg-range' } },
        outside: { prop: 'outside', tokens: { fg: 'fg-outside' } },
        selected: { prop: 'selected', tokens: { bg: 'bg-selected', fg: 'fg-selected' } },
        disabled: { prop: 'disabled', tokens: { fg: 'fg-disabled' } },
    },
    previewStates: {
        hover: { bg: 'bg-hover' },
    },
    statePseudo: { today: '[data-today]', focused: '[data-focused]', inRange: '[data-in-range]', outside: '[data-outside]', selected: '[data-selected]', disabled: ':disabled', hover: ':hover' },
    // A click selects this cell and deselects the others in its grid; a disabled one ignores it.
    toggle: { prop: 'selected', once: true, exclusive: true },
    cursor: [{ value: 'pointer' }],
    parts: [],
    playOnly: [
        { id: 'hover', reason: 'pointer state; the canvas shows the rest state and the Preview panel shows hover' },
    ],
    display: {
        root: { fill: 'bg', stroke: 'border', strokeWidth: 'borderWidth', radius: 'cellSize', width: 'cellSize', height: 'cellSize' },
        label: { fill: 'fg', typography: 'textTypography' },
    },
    events: [],
};
