import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Rating (Modula WDS rating): a row of Rating Star instances, `max` of them (a count box: no Plus), the first `value` filled. Size sets the stars' size and the gap between
// them; the stars take their own Size from the Rating's (seeded). Play draws the value and a click on a star sets it (the last filled star clears it) unless Read only is on (fill-play.js); the export draws the value.

/** @type {TemplateSchema} */
export const RATING = {
    id: 'antd-rating',
    name: 'Rating',
    element: { tag: 'div', attrs: { role: 'img' }, blockClickProps: [] },
    anatomy: [
        { id: 'starsBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center' },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        value: { source: 'literal', type: 'number', default: 3 },
        max: { source: 'literal', type: 'number', default: 5 },
        // Read only: the stars show the value and a click does nothing (Modula's rating without onChange).
        readOnly: { source: 'literal', type: 'boolean', default: false },
    },
    slots: [
        {
            id: 'stars', name: 'Star', description: 'The stars of the row', holds: 'instance', accepts: ['antd-rating-star'], onlyAccepts: true, min: 1, showEmpty: true,
            layout: 'horizontal', box: 'starsBox', seed: [{ template: 'antd-rating-star', follow: { size: 'size' } }], count: 'max',
            // The first `value` stars are filled.
            fillBy: { value: 'value', prop: 'filled', readOnly: 'readOnly' },
        },
    ],
    tokens: { fromSize: ['gap'] },
    tokenKinds: { gap: 'length' },
    tokenRoles: { gap: roleLadder(['gap-xs', 'gap-xs', 'gap-xs', 'gap-sm', 'gap-sm']) },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: { starsBox: { gap: 'gap' } },
    events: [],
};
