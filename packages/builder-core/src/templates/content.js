import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Content (antd Layout.Content): the main area of a page. Its children sit in a grid of equal columns (12 for desktop, set per frame: docs/grid-plan.md); a child
// with no column span takes a whole row. Size is the five Midas steps (padding, gap between columns and rows). It goes into the Layout's content slot.
// Ant Design structure only: no fill of its own.

/** @type {TemplateSchema} */
export const CONTENT = {
    id: 'antd-content',
    name: 'Content',
    primarySlot: 'line',
    element: { tag: 'main', attrs: {}, blockClickProps: [] },
    anatomy: [
        { id: 'gridBox', kind: 'frame', layout: 'grid', primaryAlign: 'start', counterAlign: 'start', fill: true },
        { id: 'line', kind: 'text', parent: 'gridBox', fill: true, typography: 'body', defaultText: 'Content' },
    ],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    rootWidth: 960,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
    },
    slots: [
        { id: 'body', name: 'Body', description: 'The content of the page: anything, placed on the 12 column grid', holds: 'content', min: 0, showEmpty: true, fill: true, layout: 'vertical', box: 'gridBox' },
    ],
    tokens: {
        fromSize: ['padding', 'gap', 'fg', 'bodyTypography'],
    },
    tokenKinds: { fg: 'color', bodyTypography: 'typography', padding: 'length', gap: 'length' },
    tokenRoles: {
        fg: 'fg',
        bodyTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-lg', 'text-xl']),
        padding: spaceLadder([8, 12, 24, 28, 32]),
        gap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
    },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: {
        line: { fill: 'fg', typography: 'bodyTypography' },
        gridBox: { paddingX: 'padding', paddingY: 'padding', gap: 'gap' },
    },
    events: [],
};
