import { DEFAULT_SIZE_MODE, SIZE_MODES } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Table (antd Table, the grid of rows): a head box holding one header row, and a rows box holding the body rows. A new Table starts with its header row
// (Header on) and two body rows; each box takes Table Row instances only. Size is the one variable dimension: each row takes it through its seed (a Size
// change on the Table is not copied to the rows yet). The root is 720 wide at bind, then the designer's. Columns, sorting, selection, striped rows and sticky
// header are not here yet (see AGENTS.md, Antrean: Table).

/** @type {TemplateSchema} */
export const TABLE = {
    id: 'antd-table',
    name: 'Table',
    element: { tag: 'div', attrs: { role: 'table' }, blockClickProps: [] },
    anatomy: [
        { id: 'headBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true },
        { id: 'rowsBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true },
    ],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    rootWidth: 720,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        // One switch for every column: on, the header cells show a sort indicator and Play sorts the rows by the column clicked.
        sortable: { source: 'literal', type: 'boolean', default: false },
    },
    slots: [
        // The header: exactly one Table Row, with its Header on. Sortable reaches the header row, and through it the header cells.
        {
            id: 'head', name: 'Header', description: 'The header row', holds: 'instance', accepts: ['antd-table-row'], onlyAccepts: true, min: 1, max: 1, start: 1, showEmpty: true,
            layout: 'vertical', box: 'headBox', fill: true, columns: 'cells', seed: [{ template: 'antd-table-row', props: { header: true }, follow: { size: 'size' } }],
            propagate: { sortable: 'sortable' },
        },
        // The body rows: Table Rows, two to start, and the Plus row adds one.
        {
            id: 'rows', name: 'Row', description: 'The body rows of the table', holds: 'instance', accepts: ['antd-table-row'], onlyAccepts: true, min: 0, start: 2, showEmpty: true,
            layout: 'vertical', box: 'rowsBox', fill: true, columns: 'cells', seed: [{ template: 'antd-table-row', props: {}, follow: { size: 'size' } }],
        },
    ],
    tokens: {},
    tokenKinds: {},
    tokenRoles: {},
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: {},
    events: [],
};
