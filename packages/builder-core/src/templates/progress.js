import { DEFAULT_SIZE_MODE, SIZE_MODES, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Progress (Modula WDS progress, line type): a rail with a filled part as wide as the value's share of the scale. The node model has no percentage width, so the filled part
// takes the Slider's `ratio` (no thumb: the whole rail is the room). Status (normal, success, error) is the fill's colour; Size is the rail's height. No info text.

const STATUSES = ['normal', 'success', 'error'];

/** @type {TemplateSchema} */
export const PROGRESS = {
    id: 'antd-progress',
    name: 'Progress',
    element: { tag: 'div', attrs: { role: 'progressbar' }, blockClickProps: [] },
    anatomy: [{ id: 'fill', kind: 'frame', layout: 'none' }],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    // 240 on the canvas: the rail's width is the designer's.
    rootWidth: 240,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        status: { source: 'variable', collection: 'Status', modes: STATUSES, defaultMode: 'normal' },
        min: { source: 'literal', type: 'number', default: 0 },
        max: { source: 'literal', type: 'number', default: 100 },
        value: { source: 'literal', type: 'number', default: 40 },
    },
    ratio: { min: 'min', max: 'max', layers: [{ layer: 'fill', to: 'value' }] },
    tokens: {
        fromSize: ['trackHeight', 'track'],
        fromStatus: ['fill'],
    },
    tokenKinds: { trackHeight: 'length', track: 'color', fill: 'color' },
    tokenRoles: {
        trackHeight: spaceLadder([4, 6, 8, 10, 12]),
        track: 'border-secondary',
        fill: { normal: 'brand', success: 'preset-success-solid', error: 'preset-danger-solid', default: 'brand' },
    },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: {
        root: { fill: 'track', radius: 'trackHeight', height: 'trackHeight' },
        fill: { fill: 'fill', radius: 'trackHeight', height: 'trackHeight' },
    },
    events: [],
};
