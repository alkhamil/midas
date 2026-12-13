import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Stepper (Modula WDS stepper): a row of Step instances, three to start; the Plus row adds one. Each step carries its own status, number and connector (turn the last
// step's connector off). Size sets the gap between steps; a new step takes the Stepper's Size (creation only). Not built: a vertical stepper, a `current` index that sets the
// statuses by place.

/** @type {TemplateSchema} */
export const STEPPER = {
    id: 'antd-stepper',
    name: 'Stepper',
    element: { tag: 'ol', attrs: {}, blockClickProps: [] },
    anatomy: [
        { id: 'itemsBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center' },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
    },
    slots: [
        {
            id: 'items', name: 'Step', description: 'The steps of the row', holds: 'instance', accepts: ['antd-step'], onlyAccepts: true, min: 1, showEmpty: true,
            layout: 'horizontal', box: 'itemsBox', seed: [{ template: 'antd-step', props: { title: 'Step title' }, follow: { size: 'size' } }], start: 3,
        },
    ],
    tokens: {
        fromSize: ['gap'],
    },
    tokenKinds: { gap: 'length' },
    tokenRoles: {
        gap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
    },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: {
        itemsBox: { gap: 'gap' },
    },
    events: [],
};
