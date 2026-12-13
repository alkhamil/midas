import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Segmented (Modula WDS segmented control; antd Segmented structure): a filled track holding Segment instances, one selected. A new one starts with three, the first
// selected, and the Plus row adds one. Size sets the track's padding and radius; the segments take their own Size (seeded from the track's). Full width makes the track
// fill its parent and the segments share it equally. Use it to switch a view, Tabs when it controls panels.

/** @type {TemplateSchema} */
export const SEGMENTED = {
    id: 'antd-segmented',
    name: 'Segmented',
    element: { tag: 'div', attrs: { role: 'radiogroup' }, blockClickProps: [] },
    anatomy: [
        { id: 'itemsBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', fill: true },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        fullWidth: { source: 'literal', type: 'boolean', default: false, node: { key: 'root', field: 'widthSizing', values: { true: 'fill', false: 'hug' } } },
    },
    slots: [
        {
            id: 'items', name: 'Segment', description: 'The choices of the track', holds: 'instance', accepts: ['antd-segment'], onlyAccepts: true, min: 1, showEmpty: true,
            layout: 'horizontal', box: 'itemsBox', seed: [{ template: 'antd-segment', props: { label: 'Option' }, follow: { size: 'size' } }], start: 3,
            // The first segment is selected at creation, and one stays selected.
            selected: 'selected',
            // Full width is the segments' own Fill: a change here is copied to every segment (and to a new one).
            propagate: { fullWidth: 'fill' },
        },
    ],
    tokens: {
        fromSize: ['bg', 'padding', 'gap', 'radius'],
    },
    tokenKinds: { bg: 'color', padding: 'length', gap: 'length', radius: 'length' },
    // Modula: track padding 4 and radius 12 at md.
    tokenRoles: {
        bg: 'bg-subtle',
        padding: spaceLadder([2, 3, 4, 5, 6]),
        gap: roleLadder(['gap-xs', 'gap-xs', 'gap-xs', 'gap-xs', 'gap-sm']),
        radius: roleLadder(['radius-sm', 'radius', 'radius-lg', 'radius-xl', 'radius-xl']),
    },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: {
        root: { fill: 'bg', radius: 'radius', paddingX: 'padding', paddingY: 'padding' },
        itemsBox: { gap: 'gap' },
    },
    events: [],
};
