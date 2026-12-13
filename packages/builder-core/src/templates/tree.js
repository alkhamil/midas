import { DEFAULT_SIZE_MODE, SIZE_MODES } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Tree (Modula WDS tree): a column of Tree Node rows, one selected; four to start, the first selected, and the Plus row adds one. A node's Level indents it under the one above.
// A new node takes the Tree's Size (creation only).

/** @type {TemplateSchema} */
export const TREE = {
    id: 'antd-tree',
    name: 'Tree',
    element: { tag: 'ul', attrs: { role: 'tree' }, blockClickProps: [] },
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
        { id: 'items', name: 'Node', description: 'The rows of the tree', holds: 'instance', accepts: ['antd-tree-node'], onlyAccepts: true, min: 1, showEmpty: true, layout: 'vertical', box: 'itemsBox', seed: [{ template: 'antd-tree-node', props: { label: 'Node' }, follow: { size: 'size' } }], start: 4, selected: 'selected' },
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
