import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Menu (antd Menu, the vertical inline menu; the side navigation): a column of Nav Item instances. The items box holds the nav items only; a new Menu
// starts with three, the first active, and the Plus row adds one more. Selecting is exclusive in the box (see Nav Item) and the first item stays active
// when none is. Size sets the padding and the gap of the column; each item takes its own Size (set on each item). Ant Design structure only: no sub menus,
// no groups, no collapsed look, no header or footer.

/** @type {TemplateSchema} */
export const MENU = {
    id: 'antd-menu',
    name: 'Menu',
    element: { tag: 'nav', attrs: { role: 'menu' }, blockClickProps: [] },
    anatomy: [
        { id: 'itemsBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true },
    ],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    rootWidth: 240,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
    },
    slots: [
        {
            id: 'items', name: 'Nav Item', description: 'The Nav Item rows of the menu', holds: 'instance', accepts: ['antd-nav-item'], onlyAccepts: true, min: 0, showEmpty: true,
            layout: 'vertical', box: 'itemsBox', seed: [{ template: 'antd-nav-item', props: { label: 'Nav item' }, follow: { size: 'size' } }], start: 3,
            // The first item is active at creation, and stays active until another is picked: the box keeps one of its items active.
            selected: 'active',
        },
    ],
    tokens: {
        fromSize: ['bg', 'paddingX', 'paddingY', 'gap'],
    },
    tokenKinds: { bg: 'color', paddingX: 'length', paddingY: 'length', gap: 'length' },
    tokenRoles: {
        bg: 'bg',
        paddingX: spaceLadder([4, 8, 8, 12, 12]),
        paddingY: spaceLadder([4, 8, 8, 12, 12]),
        gap: roleLadder(['gap-xs', 'gap-xs', 'gap-xs', 'gap-sm', 'gap-sm']),
    },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: {
        root: { fill: 'bg', paddingX: 'paddingX', paddingY: 'paddingY' },
        itemsBox: { gap: 'gap' },
    },
    events: [],
};
