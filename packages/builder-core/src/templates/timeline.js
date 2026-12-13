import { DEFAULT_SIZE_MODE, SIZE_MODES } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Timeline (Modula WDS timeline): a column of Timeline Item instances, three to start; the Plus row adds one. The items' connectors join them, so the column has no gap
// of its own. A new item takes the Timeline's Size (creation only).

/** @type {TemplateSchema} */
export const TIMELINE = {
    id: 'antd-timeline',
    name: 'Timeline',
    element: { tag: 'ol', attrs: {}, blockClickProps: [] },
    anatomy: [
        { id: 'itemsBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start' },
    ],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
    },
    slots: [
        { id: 'items', name: 'Event', description: 'The events of the column', holds: 'instance', accepts: ['antd-timeline-item'], onlyAccepts: true, min: 1, showEmpty: true, layout: 'vertical', box: 'itemsBox', seed: [{ template: 'antd-timeline-item', props: { title: 'Event title' }, follow: { size: 'size' } }], start: 3 },
    ],
    tokens: {},
    tokenKinds: {},
    tokenRoles: {},
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: {},
    events: [],
};
