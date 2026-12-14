import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Pagination (antd Pagination): an optional Selection item (the rows-per-page Compact Select and the "Showing" text) and the Navigation: first, previous,
// the page numbers, next, last. The page numbers are a box of Pagination Items: `pageCount` says how many pages there are, and the box shows a window of
// at most 7 of them with ellipses (box-window.js); `page` is the current one (its item takes the active state). Prev and next are icon slots. Size sets
// the cell, the icons, the text and the gaps. The arrows step the page in Play (`pageStep`), and the ones that go back (first, previous) are muted on page 1, the ones that go forward (next, last) on the last page (derived atStart / atEnd, as InputNumber's limits).

/** @type {TemplateSchema} */
export const PAGINATION = {
    id: 'antd-pagination',
    name: 'Pagination',
    primarySlot: 'rowsText',
    sampleProps: { pageCount: 5, page: 1, rowsText: 'Showing 1-10 of 100 results' },
    // A row of controls with no disabled state of its own: no disabled attribute, rule or guard.
    element: { tag: 'nav', attrs: { 'aria-label': 'Pagination' }, blockClickProps: [] },
    anatomy: [
        // The Selection item: the Compact Select (its value and chevron) and the "Showing" text. Its switch is the Show rows per page prop: off, none of it is a layer.
        { id: 'selection', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', fill: true, managed: true, shownWhen: { prop: 'showRowsPerPage', is: true } },
        { id: 'select', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', parent: 'selection', managed: true, shownWhen: { prop: 'showRowsPerPage', is: true } },
        { id: 'selectValue', kind: 'text', parent: 'select', managed: true, optional: true, typography: 'text', defaultText: '10', shownWhen: { prop: 'showRowsPerPage', is: true } },
        { id: 'selectIcon', kind: 'icon', parent: 'select', managed: true, alwaysVisible: true },
        { id: 'rowsText', kind: 'text', parent: 'selection', managed: true, optional: true, typography: 'text', shownWhen: { prop: 'showRowsPerPage', is: true } },
        // The Navigation's groups sit in the root row (the root's gap is the 12px between them): a group holds its buttons, a button its icon.
        { id: 'navPrev', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center' },
        { id: 'btnFirst', kind: 'frame', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', parent: 'navPrev' },
        { id: 'first', kind: 'icon', parent: 'btnFirst', managed: true, alwaysVisible: true },
        { id: 'btnPrev', kind: 'frame', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', parent: 'navPrev' },
        { id: 'prev', kind: 'icon', parent: 'btnPrev', managed: true, alwaysVisible: true },
        { id: 'pagesBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center' },
        { id: 'navNext', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center' },
        { id: 'btnNext', kind: 'frame', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', parent: 'navNext' },
        { id: 'next', kind: 'icon', parent: 'btnNext', managed: true, alwaysVisible: true },
        { id: 'btnLast', kind: 'frame', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', parent: 'navNext' },
        { id: 'last', kind: 'icon', parent: 'btnLast', managed: true, alwaysVisible: true },
    ],
    icons: [
        { slot: 'selectIcon', component: 'selectIcon', label: 'Rows icon', role: 'chevronDown', tokens: { colour: 'fg', disabledColour: 'fg-disabled', size: 'iconSize' } },
        { slot: 'first', component: 'firstIcon', label: 'First icon', role: 'chevronsLeft', tokens: { colour: 'nav-start-fg', disabledColour: 'fg-disabled', size: 'iconSize' } },
        { slot: 'prev', component: 'prevIcon', label: 'Previous icon', role: 'chevronLeft', tokens: { colour: 'nav-start-fg', disabledColour: 'fg-disabled', size: 'iconSize' } },
        { slot: 'next', component: 'nextIcon', label: 'Next icon', role: 'chevronRight', tokens: { colour: 'nav-end-fg', disabledColour: 'fg-disabled', size: 'iconSize' } },
        { slot: 'last', component: 'lastIcon', label: 'Last icon', role: 'chevronsRight', tokens: { colour: 'nav-end-fg', disabledColour: 'fg-disabled', size: 'iconSize' } },
    ],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    // The Figma row is 1200 wide; the Selection item fills it, so the Navigation sits at its end.
    rootWidth: 1200,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        // The page numbers: the count of Pagination Items in the box, and the current one (its item is active).
        pageCount: { source: 'literal', type: 'number', default: 5 },
        page: { source: 'literal', type: 'number', default: 1 },
        // Show rows per page: the Selection item is a layer while on, and none while off.
        showRowsPerPage: { source: 'literal', type: 'boolean', default: true },
        rowsText: { source: 'literal', type: 'string', default: 'Showing 1-10 of 100 results', node: { key: 'rowsText', field: 'text' }, visibleIf: { prop: 'showRowsPerPage', is: true }, remembered: true },
        // The icons: the role glyph until the designer picks another (as Icon Button's icon does).
        selectIcon: { source: 'literal', type: 'iconComponent', default: null },
        firstIcon: { source: 'literal', type: 'iconComponent', default: null },
        prevIcon: { source: 'literal', type: 'iconComponent', default: null },
        nextIcon: { source: 'literal', type: 'iconComponent', default: null },
        lastIcon: { source: 'literal', type: 'iconComponent', default: null },
        // True on page 1 and on the last page: read from page and pageCount (never stored), they mute the arrows that cannot move.
        atStart: { source: 'literal', type: 'boolean', default: false, derived: { value: 'page', limit: 1, cmp: 'lte' } },
        atEnd: { source: 'literal', type: 'boolean', default: false, derived: { value: 'page', limit: 'pageCount', cmp: 'gte' } },
    },
    slots: [
        // The page numbers: one Pagination Item per page (`pageCount`), the current one active (`page`). Not Plus: the count decides.
        {
            id: 'pages', name: 'Page', description: 'The page numbers, one per page', holds: 'instance', accepts: ['antd-pagination-item'], onlyAccepts: true, min: 0, showEmpty: true,
            layout: 'horizontal', box: 'pagesBox', seed: [{ template: 'antd-pagination-item', props: { label: '1' }, follow: { size: 'size' } }],
            count: 'pageCount', current: 'active', window: { page: 'page' },
        },
    ],
    tokens: {
        fromSize: ['cell', 'iconSize', 'radius', 'gap', 'gapSmall', 'paddingX', 'paddingY', 'borderWidth', 'textTypography', 'bg', 'fg', 'fg-disabled', 'border', 'page-hover', 'nav-start-fg', 'nav-end-fg'],
    },
    tokenKinds: {
        cell: 'length', iconSize: 'length', radius: 'length', gap: 'length', gapSmall: 'length', paddingX: 'length', paddingY: 'length', borderWidth: 'length',
        textTypography: 'typography',
        bg: 'color', fg: 'color', 'fg-disabled': 'color', border: 'color', 'page-hover': 'color', 'nav-start-fg': 'color', 'nav-end-fg': 'color',
    },
    tokenRoles: {
        cell: roleLadder(['height-xs', 'height-sm', 'height', 'height-lg', 'height-xl']),
        iconSize: roleLadder(['icon-xs', 'icon-sm', 'icon-md', 'icon-lg', 'icon-xl']),
        radius: roleLadder(['radius-xs', 'radius-sm', 'radius', 'radius-lg', 'radius-xl']),
        gap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
        gapSmall: roleLadder(['gap-xs', 'gap-xs', 'gap-xs', 'gap-sm', 'gap']),
        paddingX: roleLadder(['padding-x-xs', 'padding-x-sm', 'button-padding-x-md', 'button-padding-x-lg', 'button-padding-x-xl']),
        paddingY: roleLadder(['padding-y-xs', 'padding-y-sm', 'gap-lg', 'gap-lg', 'gap-xl']),
        borderWidth: 'border-width',
        textTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-base', 'text-lg']),
        bg: 'bg',
        fg: 'fg',
        'fg-disabled': 'fg-disabled',
        border: 'border',
        'page-hover': 'bg-subtle',
        'nav-start-fg': 'fg',
        'nav-end-fg': 'fg',
    },
    // A limit mutes the arrows that cannot move: the colour token of those icons takes the disabled colour while it holds.
    persistentStates: {
        atStart: { prop: 'atStart', tokens: { 'nav-start-fg': 'fg-disabled' } },
        atEnd: { prop: 'atEnd', tokens: { 'nav-end-fg': 'fg-disabled' } },
    },
    previewStates: {},
    statePseudo: { atStart: '[data-at-start]', atEnd: '[data-at-end]' },
    // Each arrow steps the page in Play and takes a fill on hover (the page numbers are Pagination Items, which hover themselves); at its limit it is muted and takes no click.
    press: [
        { slot: 'btnFirst', pageStep: 'first', hoverFill: 'page-hover', blockedBy: 'atStart' },
        { slot: 'btnPrev', pageStep: 'prev', hoverFill: 'page-hover', blockedBy: 'atStart' },
        { slot: 'btnNext', pageStep: 'next', hoverFill: 'page-hover', blockedBy: 'atEnd' },
        { slot: 'btnLast', pageStep: 'last', hoverFill: 'page-hover', blockedBy: 'atEnd' },
    ],
    parts: [],
    playOnly: [],
    display: {
        root: { fill: 'bg', gap: 'gap', paddingX: 'paddingX', paddingY: 'paddingY' },
        selection: { gap: 'gap' },
        select: { fill: 'bg', stroke: 'border', strokeWidth: 'borderWidth', radius: 'radius', paddingX: 'paddingX', paddingY: 'paddingY', gap: 'gapSmall' },
        selectValue: { fill: 'fg', typography: 'textTypography' },
        selectIcon: { size: 'iconSize' },
        rowsText: { fill: 'fg', typography: 'textTypography' },
                navNext: { gap: 'gapSmall' },
        btnFirst: { size: 'cell', radius: 'radius' },
        btnPrev: { size: 'cell', radius: 'radius' },
        btnNext: { size: 'cell', radius: 'radius' },
        btnLast: { size: 'cell', radius: 'radius' },
        first: { size: 'iconSize' },
        prev: { size: 'iconSize' },
        next: { size: 'iconSize' },
        last: { size: 'iconSize' },
    },
    events: [],
};
