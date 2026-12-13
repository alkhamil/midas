import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Accordion (Modula WDS accordion): a column of Accordion Item instances, three to start; the Plus row adds one. Each item opens on its own unless Single open is on (opening one
// closes the others, in Play). Appearance and Size are the items' own collections: a new item takes the Accordion's (creation only). Box items are apart by a gap; underline
// items touch, their bottom lines being the dividers.

/** @type {TemplateSchema} */
export const ACCORDION = {
    id: 'antd-accordion',
    name: 'Accordion',
    element: { tag: 'div', attrs: {}, blockClickProps: [] },
    anatomy: [
        { id: 'itemsBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true },
    ],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    // 400 on the canvas, a node-owned width the designer changes.
    rootWidth: 400,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        appearance: { source: 'variable', collection: 'Appearance', modes: ['box', 'underline'], defaultMode: 'box', control: 'segmented' },
        // Single open: the items close each other (Modula's single mode); off, each opens on its own. The items take it as their own `single`.
        single: { source: 'literal', type: 'boolean', default: false },
    },
    slots: [
        {
            id: 'items', name: 'Item', description: 'The sections of the accordion', holds: 'instance', accepts: ['antd-accordion-item'], onlyAccepts: true, min: 1, showEmpty: true, fill: true,
            layout: 'vertical', box: 'itemsBox', seed: [{ template: 'antd-accordion-item', follow: { size: 'size', appearance: 'appearance' } }], start: 3,
            propagate: { single: 'single' },
        },
    ],
    tokens: {
        fromAppearance: ['gap'],
    },
    tokenKinds: { gap: 'length' },
    tokenRoles: {
        gap: { box: 'gap', underline: 'padding-none' },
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
