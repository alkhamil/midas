import { typographyBase } from './typography-base.js';
import { spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Table Cell (antd Table, one cell of a row): a run of text in a cell. Size sets its text style and its padding (antd's small, middle and default cell padding:
// xs and sm take small, md middle, lg and xl default). Header swaps the fill to the table's header fill and the text to its strong style (the header row's
// cells). Sortable (set by the Table, through its header row) adds the sort indicator after the label: two stacked triangles, the one of the sort direction
// lit in Play (press.js applySort). Type and the text styles are Typography's (typography-base.js). The label is a managed text layer, made while its text
// is not empty. Not an antd component on its own: a Table Row holds its cells.

const base = typographyBase({ dimension: 'size' });

// Each caret is a 12 x 6 triangle in the text colour (antd's sorter: a small caret, the two stacked close together). Its width and height are tokens of its own.
const CARET_TOKENS = { colour: 'fg', disabledColour: 'fg', size: 'caretWidth', height: 'caretHeight' };

/** @type {TemplateSchema} */
export const TABLE_CELL = {
    id: 'antd-table-cell',
    name: 'Table Cell',
    primarySlot: 'label',
    sampleProps: { label: 'Cell' },
    element: { tag: 'div', attrs: { role: 'cell' }, blockClickProps: [] },
    anatomy: [
        // The label fills the cell, so the sort carets sit at its right edge, as antd's sorter does (the title takes the free width).
        { ...base.anatomy.label, fill: true },
        // The indicator is a box of its own (the press target: a click on it sorts the column) holding the two triangles. Present while Sortable is on.
        { id: 'sortBox', kind: 'frame', layout: 'vertical', primaryAlign: 'center', counterAlign: 'center', managed: true, shownWhen: { prop: 'sortable', is: true } },
        { id: 'sortUp', kind: 'icon', parent: 'sortBox', optional: true, managed: true },
        { id: 'sortDown', kind: 'icon', parent: 'sortBox', optional: true, managed: true },
    ],
    icons: [
        { show: 'sortable', slot: 'sortUp', component: 'sortUpIcon', role: 'sortUp', tokens: CARET_TOKENS },
        { show: 'sortable', slot: 'sortDown', component: 'sortDownIcon', role: 'sortDown', tokens: CARET_TOKENS },
    ],
    rootLayout: 'horizontal',
    // The label and the sort carets sit on the row's centre line, as antd's sorter does.
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    props: {
        ...base.props,
        ...base.literal,
        header: { source: 'literal', type: 'boolean', default: false },
        // Set by the Table's header row (propagate); a cell in a body row is never sortable.
        sortable: { source: 'literal', type: 'boolean', default: false },
        sortUpIcon: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { prop: 'sortable', is: true }, remembered: true },
        sortDownIcon: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { prop: 'sortable', is: true }, remembered: true },
    },
    tokens: {
        ...base.tokens,
        fromType: [...base.tokens.fromType, 'bg-header', 'bg-hover', 'borderRow', 'borderWidthRow'],
        fromSize: [...base.tokens.fromSize, 'caretWidth', 'caretHeight', 'caretGap', 'cellPaddingX', 'cellPaddingY', 'cellGap'],
    },
    tokenKinds: { ...base.tokenKinds, 'bg-header': 'color', 'bg-hover': 'color', borderRow: 'color', borderWidthRow: 'length', caretWidth: 'length', caretHeight: 'length', caretGap: 'length', cellPaddingX: 'length', cellPaddingY: 'length', cellGap: 'length' },
    tokenRoles: {
        ...base.tokenRoles,
        'bg-header': 'bg-subtle',
        // antd's row hover: every cell of the hovered row takes it (the header's cells keep their own fill).
        'bg-hover': 'bg-subtle',
        // A body cell is a white container (antd's table body), so it reads on any page; the header takes the subtle fill above.
        bg: 'bg',
        // antd's row split: a 1px secondary border under every cell (the header's too).
        borderRow: 'border-secondary',
        borderWidthRow: 'border-width',
        caretWidth: spaceLadder([12, 12, 12, 12, 12]),
        caretHeight: spaceLadder([6, 6, 6, 6, 6]),
        // The space between the two carets (antd's caret overlap, close to none).
        caretGap: spaceLadder([2, 2, 2, 2, 2]),
        // antd's cell padding: small 8 / 8 (xs, sm), middle 12 / 8 (md), default 16 / 16 (lg, xl). Block is the vertical, inline the horizontal.
        cellPaddingX: spaceLadder([8, 8, 8, 16, 16]),
        cellPaddingY: spaceLadder([8, 8, 12, 16, 16]),
        // antd's marginXXS (4) between the label and the carets, at every size.
        cellGap: spaceLadder([4, 4, 4, 4, 4]),
    },
    persistentStates: {
        ...base.persistentStates,
        // The header row's cells: a fill of their own, and the strong text style.
        header: { prop: 'header', tokens: { bg: 'bg-header', labelTypography: 'strongTypography' }, marker: true },
    },
    previewStates: { hover: { bg: 'bg-hover' } },
    // Hover is the ROW's: a cell is hovered while the row it sits in is (the stylesheet's :is() reads the row's class).
    statePseudo: { ...base.statePseudo, header: '[data-header]', hover: ':is(.antd-table-row:hover *)' },
    motion: { transitions: [{ key: 'root', props: ['background-color'], duration: 'var(--motion-duration-base)', timing: 'var(--motion-easing-out)' }] },
    // A click on the indicator sorts the column (Play only: the canvas keeps its row order). The glyphs say which one a direction lights.
    press: [{ slot: 'sortBox', sort: { asc: 'sortUp', desc: 'sortDown' } }],
    parts: [],
    playOnly: [{ id: 'hover', reason: 'pointer state of the row; the canvas shows the rest state and the Preview panel shows hover' }],
    display: {
        ...base.display,
        root: { ...base.display.root, paddingX: 'cellPaddingX', paddingY: 'cellPaddingY', gap: 'cellGap', strokeBottom: 'borderRow', bottomBorder: 'borderWidthRow' },
        sortBox: { gap: 'caretGap' },
        sortUp: { width: 'caretWidth', height: 'caretHeight' },
        sortDown: { width: 'caretWidth', height: 'caretHeight' },
    },
    events: [],
};
