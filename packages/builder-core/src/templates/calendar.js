import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Calendar (Modula WDS calendar; antd Calendar structure): a header (an arrow back, the title, an arrow on), the weekday labels (the day view only) and a grid of Calendar Rows
// of Day Cells. Type is the view: date (6 weeks of 7 days), month (4 rows of 3) or year (4 rows of 3 years); the rows and their columns follow it (derived props). The studio writes the title, and each
// cell's label, ISO value and flags, from Year, Month, Value (the chosen date), Today and the Min and Max dates (calendar-grid.js). Size sets the cells and the padding.
// In Play the arrows move the view and the title switches it (date, month, year), picking a month or a year goes back down (calendar-play.js); the export draws the date its props say.
// Not built: keyboard navigation.

/** The arrows are quiet icons that darken on hover (Play and the export only). */
const ARROW_TOKENS = { colour: 'fg', disabledColour: 'fg', size: 'iconSize', hoverColour: 'fg-hover' };
/** A weekday label: a cell-wide frame that centres its text (a text takes no width of its own). */
const weekday = (i, text) => [
    { id: `weekday${i}`, kind: 'frame', parent: 'weekdays', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center' },
    { id: `weekdayText${i}`, kind: 'text', parent: `weekday${i}`, typography: 'weekday', defaultText: text },
];

/** @type {TemplateSchema} */
export const CALENDAR = {
    id: 'antd-calendar',
    name: 'Calendar',
    primarySlot: 'title',
    sampleProps: { title: 'December 2026', value: '2026-12-13', today: '2026-12-13' },
    element: { tag: 'div', attrs: { role: 'grid' }, blockClickProps: [] },
    anatomy: [
        { id: 'header', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', fill: true },
        // Each arrow is an icon in a box of its own, and the title is a text in one: a press names a frame, so Play can move the view.
        { id: 'prevBox', kind: 'frame', parent: 'header', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center' },
        { id: 'prev', kind: 'icon', parent: 'prevBox', managed: true, alwaysVisible: true },
        { id: 'titleBox', kind: 'frame', parent: 'header', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', fill: true },
        { id: 'title', name: 'Title', kind: 'text', parent: 'titleBox', optional: true, managed: true, typography: 'title', shownWhen: { prop: 'title', empty: false } },
        { id: 'nextBox', kind: 'frame', parent: 'header', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center' },
        { id: 'next', kind: 'icon', parent: 'nextBox', managed: true, alwaysVisible: true },
        // The weekday labels head the day view only.
        { id: 'weekdays', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', managed: true, shownWhen: { prop: 'type', is: 'date' } },
        ...['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].flatMap((d, i) => weekday(i, d)),
        { id: 'weeksBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start' },
    ],
    icons: [
        { slot: 'prev', component: 'prevIcon', role: 'chevronLeft', label: 'Previous icon', tokens: ARROW_TOKENS },
        { slot: 'next', component: 'nextIcon', role: 'chevronRight', label: 'Next icon', tokens: ARROW_TOKENS },
    ],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        type: { source: 'literal', type: 'enum', options: ['date', 'month', 'year'], labels: { date: 'Date', month: 'Month', year: 'Year' }, default: 'date', control: 'segmented' },
        year: { source: 'literal', type: 'number', default: 2026 },
        month: { source: 'literal', type: 'number', default: 12 },
        // The dates are ISO texts ('yyyy-mm-dd'); empty means none.
        value: { source: 'literal', type: 'string', default: '' },
        // A range: Value is its start and End its end; the days between them are in range, and Max days limits it (Play).
        range: { source: 'literal', type: 'boolean', default: false },
        valueEnd: { source: 'literal', type: 'string', default: '', visibleIf: { prop: 'range', is: true } },
        maxRangeDays: { source: 'literal', type: 'number', default: null, visibleIf: { prop: 'range', is: true } },
        today: { source: 'literal', type: 'string', default: '' },
        minDate: { source: 'literal', type: 'string', default: '' },
        maxDate: { source: 'literal', type: 'string', default: '' },
        // The title and the grid's shape come from the view and the date: written by the studio, read from the others.
        title: { source: 'literal', type: 'string', default: 'December 2026', node: { key: 'title', field: 'text' } },
        weeks: { source: 'literal', type: 'number', default: 6, derived: { map: { prop: 'type', values: { date: 6, month: 4, year: 4 } } } },
        columns: { source: 'literal', type: 'number', default: 7, derived: { map: { prop: 'type', values: { date: 7, month: 3, year: 3 } } } },
        prevIcon: { source: 'literal', type: 'iconComponent', default: null },
        nextIcon: { source: 'literal', type: 'iconComponent', default: null },
    },
    slots: [
        {
            id: 'rows', name: 'Row', description: 'The rows of the grid', holds: 'instance', accepts: ['antd-calendar-row'], onlyAccepts: true, min: 1, showEmpty: true,
            layout: 'vertical', box: 'weeksBox', seed: [{ template: 'antd-calendar-row', follow: { size: 'size' } }], count: 'weeks',
            // Every row takes the view's number of columns.
            propagate: { columns: 'columns' },
        },
    ],
    // The title, the cells' text and flags are written from these.
    calendar: { type: 'type', year: 'year', month: 'month', value: 'value', end: 'valueEnd', maxDays: 'maxRangeDays', range: 'range', today: 'today', min: 'minDate', max: 'maxDate', title: 'title', rows: 'rows', titleSlot: 'title', weekdaysSlot: 'weekdays' },
    // The arrows move the view; the title switches it.
    press: [{ slot: 'prevBox', calendar: 'prev' }, { slot: 'nextBox', calendar: 'next' }, { slot: 'titleBox', calendar: 'view' }],
    tokens: {
        fromSize: ['bg', 'padding', 'gap', 'radius', 'border', 'borderWidth', 'iconSize', 'fg', 'fg-hover', 'fg-weekday', 'titleTypography', 'weekdayTypography', 'cellSize'],
    },
    tokenKinds: {
        bg: 'color', border: 'color', fg: 'color', 'fg-hover': 'color', 'fg-weekday': 'color',
        padding: 'length', gap: 'length', radius: 'length', borderWidth: 'length', iconSize: 'length', cellSize: 'length',
        titleTypography: 'typography', weekdayTypography: 'typography',
    },
    // Modula: radius 12, padding 16, 40px cells at md.
    tokenRoles: {
        bg: 'bg',
        border: 'border-secondary',
        fg: 'fg',
        'fg-hover': 'fg-secondary',
        'fg-weekday': 'fg-secondary',
        padding: spaceLadder([8, 12, 16, 20, 24]),
        gap: spaceLadder([4, 6, 8, 10, 12]),
        radius: roleLadder(['radius-sm', 'radius', 'radius-lg', 'radius-lg', 'radius-xl']),
        borderWidth: 'border-width',
        iconSize: roleLadder(['icon-xs', 'icon-sm', 'icon-md', 'icon-lg', 'icon-xl']),
        cellSize: spaceLadder([24, 32, 40, 56, 64]),
        titleTypography: roleLadder(['text-xs-strong', 'text-sm-strong', 'text-base-strong', 'text-lg-strong', 'text-xl-strong']),
        weekdayTypography: roleLadder(['text-xs', 'text-xs', 'text-sm', 'text-base', 'text-lg']),
    },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: {
        root: { fill: 'bg', stroke: 'border', strokeWidth: 'borderWidth', radius: 'radius', paddingX: 'padding', paddingY: 'padding', gap: 'gap' },
        prevBox: { size: 'iconSize' },
        nextBox: { size: 'iconSize' },
        title: { fill: 'fg', typography: 'titleTypography' },
        prev: { size: 'iconSize' },
        next: { size: 'iconSize' },
        ...Object.fromEntries(Array.from({ length: 7 }, (_, i) => [`weekday${i}`, { width: 'cellSize' }])),
        ...Object.fromEntries(Array.from({ length: 7 }, (_, i) => [`weekdayText${i}`, { fill: 'fg-weekday', typography: 'weekdayTypography' }])),
    },
    events: [],
};
