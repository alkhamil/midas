import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Pagination Item (one slot of a Pagination's page list): a box of the cell size holding its label. The label is a page number, or an ellipsis (the
// box's sync writes both, from the window of pages; see box-window.js). The current page (active) takes the current fill and text. An ellipsis is
// disabled: it takes no hover and no click. Size is the one variable dimension. Ant Design structure only.

/** @type {TemplateSchema} */
export const PAGINATION_ITEM = {
    id: 'antd-pagination-item',
    name: 'Pagination Item',
    primarySlot: 'label',
    sampleProps: { label: '1' },
    element: { tag: 'button', attrs: {}, disabledState: 'disabled', blockClickProps: [] },
    anatomy: [
        { id: 'label', kind: 'text', optional: true, managed: true, typography: 'page', shownWhen: { prop: 'label', empty: false } },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'center',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        label: { source: 'literal', type: 'string', default: '1', node: { key: 'label', field: 'text' } },
        active: { source: 'literal', type: 'boolean', default: false },
        disabled: { source: 'literal', type: 'boolean', default: false },
    },
    tokens: {
        fromSize: ['cell', 'radius', 'pageTypography', 'bg', 'fg', 'fg-disabled', 'page-current', 'page-current-fg', 'page-hover'],
    },
    tokenKinds: { cell: 'length', radius: 'length', pageTypography: 'typography', bg: 'color', fg: 'color', 'fg-disabled': 'color', 'page-current': 'color', 'page-current-fg': 'color', 'page-hover': 'color' },
    tokenRoles: {
        cell: roleLadder(['height-xs', 'height-sm', 'height', 'height-lg', 'height-xl']),
        radius: roleLadder(['radius-xs', 'radius-sm', 'radius', 'radius-lg', 'radius-xl']),
        pageTypography: roleLadder(['text-xs-medium', 'text-sm-medium', 'text-base-medium', 'text-base-medium', 'text-lg-medium']),
        bg: 'transparent',
        fg: 'fg',
        'fg-disabled': 'fg-disabled',
        'page-current': 'preset-primary-solid',
        'page-current-fg': 'bg',
        'page-hover': 'bg-subtle',
    },
    // The current page: its own fill and text, the way antd's active page number is drawn.
    persistentStates: {
        active: { prop: 'active', tokens: { bg: 'page-current', fg: 'page-current-fg' } },
        // An ellipsis: no hover and no click, the text drawn dimmed.
        disabled: { prop: 'disabled', tokens: { fg: 'fg-disabled' } },
    },
    previewStates: {
        hover: { bg: 'page-hover' },
    },
    statePseudo: { active: '[data-active]', disabled: ':disabled', hover: ':hover' },
    parts: [],
    playOnly: [
        { id: 'hover', reason: 'pointer state; the canvas shows the rest state and the Preview panel shows hover' },
    ],
    display: {
        root: { size: 'cell', radius: 'radius', fill: 'bg' },
        label: { fill: 'fg', typography: 'pageTypography' },
    },
    events: [],
};
