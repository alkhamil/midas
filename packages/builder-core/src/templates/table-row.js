import { DEFAULT_SIZE_MODE, SIZE_MODES } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Table Row (one row of an antd Table): a row of Table Cell instances. The cells box holds the cells only; a new row starts with three, and the Plus row
// adds one more to this row. The cells fill the row, so equal cells share its width (the Auto width). Header is the row's own prop: it is copied to every
// cell (propagate), so a header row's cells take the header fill and strong text. Size is the one variable dimension and reaches the cells as theirs.
// Selection, striped rows and per-column widths are not here yet (see AGENTS.md, Antrean: Table).

/** @type {TemplateSchema} */
export const TABLE_ROW = {
    id: 'antd-table-row',
    name: 'Table Row',
    element: { tag: 'div', attrs: { role: 'row' }, blockClickProps: [] },
    anatomy: [
        // The cells share the row as antd's columns do: each takes its content, and the free width is split equally (contentShare).
        { id: 'cellsBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'start', fill: true, contentShare: true },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        header: { source: 'literal', type: 'boolean', default: false },
        // Set by the Table's header row (propagate): the header cells of the column show the sort indicator.
        sortable: { source: 'literal', type: 'boolean', default: false },
    },
    slots: [
        // The cells: only Table Cells, at least one, three to start. Each cell fills the row, so the cells share it equally.
        {
            id: 'cells', name: 'Cell', description: 'The Table Cell cells of the row', holds: 'instance', accepts: ['antd-table-cell'], onlyAccepts: true, min: 1, start: 3, showEmpty: true,
            layout: 'horizontal', box: 'cellsBox', fill: true, seed: [{ template: 'antd-table-cell', props: { label: 'Cell' }, follow: { size: 'size' } }],
            // The header prop is the row's own: a change here is copied to every cell in the row (and to a new one).
            propagate: { header: 'header', sortable: 'sortable' },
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
