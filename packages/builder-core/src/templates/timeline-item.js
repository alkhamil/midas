import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Timeline Item (Modula WDS timeline): a dot with the connector to the next item under it, and a column of text (a title, a description). Color is the dot's colour
// (default, success, error). Size is the five Midas steps. Turn the connector off on the last item. Ant Design structure only.

const COLORS = ['default', 'success', 'error'];

/** @type {TemplateSchema} */
export const TIMELINE_ITEM = {
    id: 'antd-timeline-item',
    name: 'Timeline Item',
    primarySlot: 'title',
    sampleProps: { title: 'Event title' },
    element: { tag: 'li', attrs: {}, blockClickProps: [] },
    anatomy: [
        { id: 'rail', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'center' },
        { id: 'dot', kind: 'frame', parent: 'rail', layout: 'none' },
        { id: 'connector', kind: 'frame', parent: 'rail', layout: 'none', managed: true, shownWhen: { prop: 'connector', is: true } },
        { id: 'textBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start' },
        { id: 'title', name: 'Title', kind: 'text', parent: 'textBox', optional: true, managed: true, typography: 'title', shownWhen: { prop: 'title', empty: false } },
        { id: 'description', name: 'Description', kind: 'text', parent: 'textBox', optional: true, managed: true, typography: 'description', shownWhen: { prop: 'description', empty: false } },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        color: { source: 'variable', collection: 'Color', modes: COLORS, defaultMode: 'default' },
        title: { source: 'literal', type: 'string', default: 'Event title', node: { key: 'title', field: 'text' } },
        description: { source: 'literal', type: 'string', default: '', node: { key: 'description', field: 'text' } },
        connector: { source: 'literal', type: 'boolean', default: true },
    },
    tokens: {
        fromSize: ['dotSize', 'gap', 'textGap', 'connectorLength', 'connectorThickness', 'titleTypography', 'descriptionTypography', 'connector-bg', 'fgTitle', 'fgText'],
        fromColor: ['dot-bg'],
    },
    tokenKinds: {
        dotSize: 'length', gap: 'length', textGap: 'length', connectorLength: 'length', connectorThickness: 'length',
        titleTypography: 'typography', descriptionTypography: 'typography',
        'dot-bg': 'color', 'connector-bg': 'color', fgTitle: 'color', fgText: 'color',
    },
    tokenRoles: {
        dotSize: spaceLadder([6, 8, 10, 12, 14]),
        gap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
        textGap: spaceLadder([2, 2, 2, 4, 4]),
        connectorLength: spaceLadder([20, 24, 32, 40, 56]),
        connectorThickness: 'tab-indicator-height',
        titleTypography: roleLadder(['text-xs-strong', 'text-sm-strong', 'text-sm-strong', 'text-base-strong', 'text-lg-strong']),
        descriptionTypography: roleLadder(['text-xs', 'text-xs', 'text-sm', 'text-base', 'text-lg']),
        'dot-bg': { default: 'brand', success: 'preset-success-solid', error: 'preset-danger-solid' },
        'connector-bg': 'border-secondary',
        fgTitle: 'fg',
        fgText: 'fg-secondary',
    },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: {
        root: { gap: 'gap' },
        rail: {},
        dot: { fill: 'dot-bg', radius: 'dotSize', size: 'dotSize' },
        connector: { fill: 'connector-bg', width: 'connectorThickness', height: 'connectorLength' },
        textBox: { gap: 'textGap' },
        title: { fill: 'fgTitle', typography: 'titleTypography' },
        description: { fill: 'fgText', typography: 'descriptionTypography' },
    },
    events: [],
};
