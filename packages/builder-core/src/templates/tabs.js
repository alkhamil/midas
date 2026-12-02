import { DEFAULT_SIZE_MODE, SIZE_MODES } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Tabs (antd Tabs, the tab bar): a row of Tab instances. The items box holds the tabs only; a new Tabs starts with two, the first selected, and the Plus
// row adds one more. Selecting is exclusive in the box (a click in Play, or the Behavior tab's Active on a tab, turns the others off), and the first
// tab stays selected when none is. Type sets the gap between the tabs and the card look (the tab itself takes its own Size, set on each tab). Ant Design structure only:
// no content panels, no tab positions, no add or close tabs.

/** @type {TemplateSchema} */
export const TABS = {
    id: 'antd-tabs',
    name: 'Tabs',
    element: { tag: 'div', attrs: { role: 'tablist' }, blockClickProps: [] },
    anatomy: [
        { id: 'itemsBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'end' },
        // The baseline is a line of its own under the tabs (the second child, so it sits below the items in the vertical flow).
        { id: 'baseline', kind: 'frame', layout: 'none', fill: true },
    ],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    // The tabs stack first on top by default (the canvas's Canvas stacking), so each tab's border sits over the next one's.
    rootReverseZ: true,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        // The first prop: normal, or card (the gap between the tabs, 32 or 2 = antd's card gutter; card boxes the tabs and sets their card).
        type: { source: 'variable', collection: 'Type', modes: ['normal', 'card'], defaultMode: 'normal', control: 'segmented' },
        // Has Icons: each tab takes its own icon (the tabs take the same prop).
        hasIcon: { source: 'literal', type: 'boolean', default: false },
        // Every tab shows a close icon; a click removes the tab from the bar in Play.
        closable: { source: 'literal', type: 'boolean', default: false },
        // Centred: the bar fills its width and its tabs sit in the middle; off, the bar hugs the tabs at the start.
        centered: { source: 'literal', type: 'boolean', default: false, node: { key: 'root', field: 'counterAlign', values: { true: 'center', false: 'start' } } },
        // The indicator switch: the Tabs sets it and its tabs follow (see Tab's showIndicator). Its settings show only while it is on.
        showIndicator: { source: 'literal', type: 'boolean', default: true },
        // Indicator size: Fill is the bar across the tab; Custom sets its width and align (the tabs take Custom as their own indicatorFixed).
        indicatorSize: { source: 'literal', type: 'enum', options: ['fill', 'custom'], default: 'fill', control: 'segmented', visibleIf: { prop: 'showIndicator', is: true } },
        indicatorWidth: { source: 'literal', type: 'number', default: 24, visibleIf: { all: [{ prop: 'showIndicator', is: true }, { prop: 'indicatorSize', is: 'custom' }] } },
        indicatorAlign: { source: 'literal', type: 'enum', options: ['start', 'center', 'end'], default: 'center', visibleIf: { all: [{ prop: 'showIndicator', is: true }, { prop: 'indicatorSize', is: 'custom' }] } },
    },
    slots: [
        {
            id: 'items', name: 'Tab', description: 'The Tab rows of the bar', holds: 'instance', accepts: ['antd-tab'], onlyAccepts: true, min: 0, showEmpty: true,
            layout: 'horizontal', box: 'itemsBox', seed: [{ template: 'antd-tab', props: { label: 'Tab' }, follow: { size: 'size', type: 'type' } }], start: 2,
            // The Tabs' indicator props are the tabs' own: a change here is copied to every tab in the box (and to a new one).
            propagate: { indicatorWidth: 'indicatorWidth', indicatorSize: { prop: 'indicatorFixed', is: 'custom' }, indicatorAlign: 'indicatorAlign', closable: 'closable', hasIcon: 'hasIcon', type: { prop: 'card', is: 'card' }, showIndicator: 'showIndicator' },
            // The first tab is selected at creation, and stays selected until another is picked: the box keeps one of its tabs selected.
            selected: 'active',
        },
    ],
    tokens: {
        fromSize: ['gapRoot', 'baseline', 'baselineWidth'],
        fromType: ['gap'],
    },
    tokenKinds: { gap: 'length', gapRoot: 'length', baseline: 'color', baselineWidth: 'length' },
    tokenRoles: {
        gap: { normal: 'space-32', card: 'space-2' },
        // The bar's own gap is -1: the baseline overlaps the tabs' borders, as antd's does.
        gapRoot: 'gap-overlap',
        baseline: 'border-secondary',
        baselineWidth: 'border-width',
    },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: {
        root: { gap: 'gapRoot' },
        itemsBox: { gap: 'gap' },
        baseline: { fill: 'baseline', height: 'baselineWidth' },
    },
    events: [],
};
