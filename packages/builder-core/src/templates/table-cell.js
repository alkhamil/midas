import { typographyBase } from './typography-base.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Table Cell (antd Table, one cell of a row): a run of text in a cell. Size sets its text style and padding; Header swaps the fill to the table's header
// fill and the text to its strong style (the header row's cells). Type and the text styles are Typography's (typography-base.js). The label is a managed
// text layer, made while its text is not empty. Not an antd component on its own: a Table Row holds its cells.

const base = typographyBase({ dimension: 'size' });

/** @type {TemplateSchema} */
export const TABLE_CELL = {
    id: 'antd-table-cell',
    name: 'Table Cell',
    primarySlot: 'label',
    sampleProps: { label: 'Cell' },
    element: { tag: 'div', attrs: { role: 'cell' }, blockClickProps: [] },
    anatomy: [base.anatomy.label],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    props: {
        ...base.props,
        ...base.literal,
        header: { source: 'literal', type: 'boolean', default: false },
    },
    tokens: {
        ...base.tokens,
        fromType: [...base.tokens.fromType, 'bg-header'],
    },
    tokenKinds: { ...base.tokenKinds, 'bg-header': 'color' },
    tokenRoles: { ...base.tokenRoles, 'bg-header': 'bg-subtle' },
    persistentStates: {
        ...base.persistentStates,
        // The header row's cells: a fill of their own, and the strong text style.
        header: { prop: 'header', tokens: { bg: 'bg-header', labelTypography: 'strongTypography' }, marker: true },
    },
    previewStates: {},
    statePseudo: { ...base.statePseudo, header: '[data-header]' },
    parts: [],
    playOnly: [],
    display: base.display,
    events: [],
};
