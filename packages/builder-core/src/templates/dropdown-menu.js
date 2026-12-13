import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Dropdown Menu (antd Dropdown with a menu): a trigger (a Button or an Icon Button) and under it a list of Nav Item instances. The list is drawn on the canvas
// always; in Play and the export the trigger opens it (a local `open` state, the generic popup of popup.js): it sits under the trigger, flips above it when there is no
// room below, and closes on an outside click, Escape or a pick. Canvas stays the source: the list is real layers, not hidden ones. Size sets the list's padding,
// radius and the gap to the trigger; the trigger and the items start in the Dropdown Menu's Size step. Ant Design structure only: no sub menus, no divider, no danger item.

/** @type {TemplateSchema} */
export const DROPDOWN_MENU = {
    id: 'antd-dropdown-menu',
    name: 'Dropdown Menu',
    element: { tag: 'div', attrs: {}, blockClickProps: [] },
    anatomy: [
        { id: 'trigger', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center' },
        { id: 'menuBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true },
    ],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
    },
    slots: [
        // The trigger: one Button or Icon Button, there from the start.
        {
            id: 'triggerContent', name: 'Trigger', description: 'The Button that opens the menu', holds: 'instance', accepts: ['button', 'icon-button'], onlyAccepts: true, min: 1, max: 1, showEmpty: true,
            layout: 'horizontal', parent: 'trigger', seed: [{ template: 'button', follow: { size: 'size' } }], seedOnCreate: true,
        },
        // The items: Nav Item instances only. A new menu starts with three; the Plus row adds one.
        {
            id: 'items', name: 'Item', description: 'The items of the menu', holds: 'instance', accepts: ['antd-nav-item'], onlyAccepts: true, min: 1, start: 3, showEmpty: true,
            layout: 'vertical', box: 'menuBox', seed: [{ template: 'antd-nav-item', props: { label: 'Menu item' }, follow: { size: 'size' } }],
        },
    ],
    tokens: {
        fromSize: ['gap', 'padding', 'radius', 'borderWidth', 'bg', 'border', 'shadow'],
    },
    tokenKinds: { gap: 'length', padding: 'length', radius: 'length', borderWidth: 'length', bg: 'color', border: 'color', shadow: 'effect' },
    tokenRoles: {
        gap: roleLadder(['gap-xs', 'gap-xs', 'gap-xs', 'gap-sm', 'gap-sm']),
        padding: spaceLadder([2, 4, 4, 4, 6]),
        radius: roleLadder(['radius-xs', 'radius-sm', 'radius', 'radius-lg', 'radius-xl']),
        borderWidth: 'border-width',
        bg: 'bg',
        border: 'border-secondary',
        shadow: 'shadow-float',
    },
    persistentStates: {},
    previewStates: {},
    statePseudo: { open: '[data-open]' },
    parts: [],
    playOnly: [],
    display: {
        root: { gap: 'gap' },
        menuBox: { fill: 'bg', stroke: 'border', strokeWidth: 'borderWidth', radius: 'radius', shadow: 'shadow', paddingX: 'padding', paddingY: 'padding' },
    },
    // The trigger's press flips the local `open` state; the menu box is the popup it shows. A Nav Item has a width of its own, so the box is not the trigger's width.
    press: [{ slot: 'trigger', toggleState: 'open' }],
    popups: [{ slot: 'items', state: 'open', closeOnPick: true }],
    events: [],
};
