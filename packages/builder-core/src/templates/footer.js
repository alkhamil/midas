import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Footer (antd Layout.Footer): a bar across the bottom of a page. A row that holds anything, with a subtle fill, a top border and padding. Size is the five
// Midas steps (padding, gap). It goes into the Layout's footer slot. Ant Design structure only.

/** @type {TemplateSchema} */
export const FOOTER = {
    id: 'antd-footer',
    name: 'Footer',
    primarySlot: 'line',
    element: { tag: 'footer', attrs: {}, blockClickProps: [] },
    anatomy: [
        { id: 'footBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', strokeSides: 'top', fill: true },
        { id: 'line', kind: 'text', parent: 'footBox', fill: true, typography: 'body', defaultText: 'Footer' },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    rootWidth: 1200,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
    },
    slots: [
        { id: 'body', name: 'Body', description: 'The content of the footer: anything', holds: 'content', min: 0, showEmpty: true, fill: true, layout: 'horizontal', box: 'footBox' },
    ],
    tokens: {
        fromSize: ['fg', 'bodyTypography', 'bg', 'border', 'lineWidth', 'paddingX', 'paddingY', 'gap'],
    },
    tokenKinds: { fg: 'color', bodyTypography: 'typography', bg: 'color', border: 'color', lineWidth: 'length', paddingX: 'length', paddingY: 'length', gap: 'length' },
    tokenRoles: {
        fg: 'fg',
        bodyTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-lg', 'text-xl']),
        bg: 'bg-subtle',
        border: 'border-secondary',
        lineWidth: 'border-width',
        paddingX: spaceLadder([8, 12, 24, 28, 32]),
        paddingY: spaceLadder([4, 8, 12, 16, 20]),
        gap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
    },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: {
        line: { fill: 'fg', typography: 'bodyTypography' },
        root: { fill: 'bg' },
        footBox: { stroke: 'border', strokeWidth: 'lineWidth', paddingX: 'paddingX', paddingY: 'paddingY', gap: 'gap' },
    },
    events: [],
};
