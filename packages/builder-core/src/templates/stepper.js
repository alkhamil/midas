import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Stepper (Modula WDS stepper): a row of Step instances, three to start; the Plus row adds one. Each step carries its own status, number and connector (turn the last
// step's connector off). Size sets the gap between steps; a new step takes the Stepper's Size (creation only). Orientation is horizontal or vertical (the steps follow it);
// `current` is the index of the current step and sets every step's status by its place (before it completed, after it upcoming; an error step keeps it; a negative
// index leaves the statuses to the designer). A step may carry a badge.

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
        orientation: { source: 'literal', type: 'enum', options: ['horizontal', 'vertical'], labels: { horizontal: 'Horizontal', vertical: 'Vertical' }, default: 'horizontal', control: 'segmented', node: { key: 'itemsBox', field: 'layout' } },
        current: { source: 'literal', type: 'number', default: 0 },
    },
    slots: [
        {
            id: 'items', name: 'Step', description: 'The steps of the row', holds: 'instance', accepts: ['antd-step'], onlyAccepts: true, min: 1, showEmpty: true,
            layout: 'horizontal', box: 'itemsBox', seed: [{ template: 'antd-step', props: { title: 'Step title' }, follow: { size: 'size' } }], start: 3,
            // The steps run the way the Stepper does, and take their status from the current index.
            propagate: { orientation: { prop: 'vertical', is: 'vertical' } },
            statusBy: { current: 'current', prop: 'status' },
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
