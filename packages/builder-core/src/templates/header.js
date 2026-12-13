import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Header (antd Layout.Header): a bar across the top of a page. A row that holds anything (a logo, a menu, buttons), with a fill, a bottom border, a minimum
// height and side padding. Size is the five Midas steps (height, padding, gap). It goes into the Layout's header slot. Ant Design structure only.

/** @type {TemplateSchema} */
export const HEADER = {
    id: 'antd-header',
    name: 'Header',
    primarySlot: 'line',
    element: { tag: 'header', attrs: {}, blockClickProps: [] },
    anatomy: [
        { id: 'headBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', strokeSides: 'bottom', fill: true },
        { id: 'line', kind: 'text', parent: 'headBox', fill: true, typography: 'body', defaultText: 'Header' },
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
        { id: 'body', name: 'Body', description: 'The content of the header: anything', holds: 'content', min: 0, showEmpty: true, fill: true, layout: 'horizontal', box: 'headBox' },
    ],
    tokens: {
        fromSize: ['fg', 'bodyTypography', 'bg', 'border', 'lineWidth', 'paddingX', 'gap', 'height'],
    },
    tokenKinds: { fg: 'color', bodyTypography: 'typography', bg: 'color', border: 'color', lineWidth: 'length', paddingX: 'length', gap: 'length', height: 'length' },
    tokenRoles: {
        fg: 'fg',
        bodyTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-lg', 'text-xl']),
        bg: 'bg',
        border: 'border-secondary',
        lineWidth: 'border-width',
        paddingX: spaceLadder([8, 12, 24, 28, 32]),
        gap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
        height: spaceLadder([32, 40, 56, 64, 72]),
    },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: {
        line: { fill: 'fg', typography: 'bodyTypography' },
        root: { fill: 'bg' },
        headBox: { stroke: 'border', strokeWidth: 'lineWidth', paddingX: 'paddingX', gap: 'gap', minHeight: 'height' },
    },
    events: [],
};
