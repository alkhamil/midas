import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Step (Modula WDS stepper step): an indicator (the step's number, or a check once it is completed), a column of text (a small label, the title, a description) and the connector
// to the next step. Status is upcoming, current, completed or error: it picks the indicator's colours and the connector's (completed leaves a coloured connector behind it). The
// number is the step's own text. Size is the five Midas steps. Not built: the status badge under the text, a vertical layout, the number following the step's place.

/** @type {TemplateSchema} */
export const STEP = {
    id: 'antd-step',
    name: 'Step',
    primarySlot: 'title',
    sampleProps: { title: 'Step title', number: '1' },
    element: { tag: 'li', attrs: {}, blockClickProps: [] },
    anatomy: [
        { id: 'indicator', kind: 'frame', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center' },
        { id: 'number', kind: 'text', parent: 'indicator', optional: true, managed: true, typography: 'number', shownWhen: { prop: 'completed', is: false } },
        // The check is a built-in glyph, made while the step is completed.
        { id: 'check', kind: 'glyph', glyph: 'checkmark', parent: 'indicator', optional: true, managed: true, shownWhen: { prop: 'completed', is: true } },
        { id: 'textBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start' },
        { id: 'label', name: 'Label', kind: 'text', parent: 'textBox', optional: true, managed: true, typography: 'label', shownWhen: { prop: 'label', empty: false } },
        { id: 'title', name: 'Title', kind: 'text', parent: 'textBox', optional: true, managed: true, typography: 'title', shownWhen: { prop: 'title', empty: false } },
        { id: 'description', name: 'Description', kind: 'text', parent: 'textBox', optional: true, managed: true, typography: 'description', shownWhen: { prop: 'description', empty: false } },
        { id: 'connector', kind: 'frame', layout: 'none', managed: true, shownWhen: { prop: 'connector', is: true } },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        // The four colours of a step are the Color collection's one mode and the states below; a single mode keeps every colour token in the collection its states swap.
        color: { source: 'variable', collection: 'Color', modes: ['default'], defaultMode: 'default' },
        status: { source: 'literal', type: 'enum', options: ['upcoming', 'current', 'completed', 'error'], labels: { upcoming: 'Upcoming', current: 'Current', completed: 'Completed', error: 'Error' }, default: 'upcoming' },
        isCurrent: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'status', is: 'current' } } },
        completed: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'status', is: 'completed' } } },
        isError: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'status', is: 'error' } } },
        number: { source: 'literal', type: 'string', default: '1', node: { key: 'number', field: 'text' } },
        label: { source: 'literal', type: 'string', default: '', node: { key: 'label', field: 'text' } },
        title: { source: 'literal', type: 'string', default: 'Step title', node: { key: 'title', field: 'text' } },
        description: { source: 'literal', type: 'string', default: '', node: { key: 'description', field: 'text' } },
        connector: { source: 'literal', type: 'boolean', default: true },
    },
    tokens: {
        fromSize: ['indicatorSize', 'checkSize', 'gap', 'textGap', 'connectorLength', 'connectorThickness', 'numberTypography', 'labelTypography', 'titleTypography', 'descriptionTypography', 'borderWidth'],
        fromColor: ['ind-bg', 'ind-bg-current', 'ind-bg-completed', 'ind-bg-error', 'ind-border', 'ind-border-current', 'ind-border-completed', 'ind-border-error', 'ind-fg', 'ind-fg-solid', 'connector-bg', 'connector-bg-completed', 'fgTitle', 'fgText'],
    },
    tokenKinds: {
        indicatorSize: 'length', checkSize: 'length', gap: 'length', textGap: 'length', connectorLength: 'length', connectorThickness: 'length', borderWidth: 'length',
        numberTypography: 'typography', labelTypography: 'typography', titleTypography: 'typography', descriptionTypography: 'typography',
        'ind-bg': 'color', 'ind-bg-current': 'color', 'ind-bg-completed': 'color', 'ind-bg-error': 'color',
        'ind-border': 'color', 'ind-border-current': 'color', 'ind-border-completed': 'color', 'ind-border-error': 'color',
        'ind-fg': 'color', 'ind-fg-solid': 'color', 'connector-bg': 'color', 'connector-bg-completed': 'color', fgTitle: 'color', fgText: 'color',
    },
    // Modula: indicator 24, connector 2 thick, gap 8 at md; current is the brand, completed the success and error the danger colour; upcoming is a quiet outline.
    tokenRoles: {
        indicatorSize: spaceLadder([16, 20, 24, 28, 32]),
        checkSize: roleLadder(['icon-xs', 'icon-xs', 'icon-sm', 'icon-md', 'icon-lg']),
        gap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
        textGap: spaceLadder([2, 2, 2, 4, 4]),
        connectorLength: spaceLadder([20, 24, 32, 40, 56]),
        connectorThickness: 'tab-indicator-height',
        borderWidth: 'border-width',
        numberTypography: roleLadder(['text-xs-strong', 'text-xs-strong', 'text-sm-strong', 'text-base-strong', 'text-lg-strong']),
        labelTypography: roleLadder(['text-xs', 'text-xs', 'text-xs', 'text-sm', 'text-base']),
        titleTypography: roleLadder(['text-xs-strong', 'text-sm-strong', 'text-sm-strong', 'text-base-strong', 'text-lg-strong']),
        descriptionTypography: roleLadder(['text-xs', 'text-xs', 'text-sm', 'text-base', 'text-lg']),
        'ind-bg': 'transparent', 'ind-bg-current': 'brand', 'ind-bg-completed': 'preset-success-solid', 'ind-bg-error': 'preset-danger-solid',
        'ind-border': 'border-secondary', 'ind-border-current': 'brand', 'ind-border-completed': 'preset-success-solid', 'ind-border-error': 'preset-danger-solid',
        'ind-fg': 'fg-secondary', 'ind-fg-solid': 'bg',
        'connector-bg': 'border-secondary', 'connector-bg-completed': 'preset-success-solid',
        fgTitle: 'fg', fgText: 'fg-secondary',
    },
    // The status swaps the indicator's fill, border and number colour, and a completed step's connector.
    persistentStates: {
        current: { prop: 'isCurrent', tokens: { 'ind-bg': 'ind-bg-current', 'ind-border': 'ind-border-current', 'ind-fg': 'ind-fg-solid' } },
        completed: { prop: 'completed', tokens: { 'ind-bg': 'ind-bg-completed', 'ind-border': 'ind-border-completed', 'connector-bg': 'connector-bg-completed' } },
        error: { prop: 'isError', tokens: { 'ind-bg': 'ind-bg-error', 'ind-border': 'ind-border-error', 'ind-fg': 'ind-fg-solid' } },
    },
    previewStates: {},
    statePseudo: { current: '[data-is-current]', completed: '[data-completed]', error: '[data-is-error]' },
    parts: [],
    playOnly: [],
    display: {
        root: { gap: 'gap' },
        indicator: { fill: 'ind-bg', stroke: 'ind-border', strokeWidth: 'borderWidth', radius: 'indicatorSize', size: 'indicatorSize' },
        number: { fill: 'ind-fg', typography: 'numberTypography' },
        check: { fill: 'ind-fg-solid', size: 'checkSize' },
        textBox: { gap: 'textGap' },
        label: { fill: 'fgText', typography: 'labelTypography' },
        title: { fill: 'fgTitle', typography: 'titleTypography' },
        description: { fill: 'fgText', typography: 'descriptionTypography' },
        connector: { fill: 'connector-bg', width: 'connectorLength', height: 'connectorThickness' },
    },
    events: [],
};
