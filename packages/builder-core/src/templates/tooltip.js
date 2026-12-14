import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Tooltip (Modula WDS tooltip; antd Tooltip structure): a trigger (any content: a Button, an icon) and a brand bubble with an optional leading icon and a short text.
// The bubble is a hover popup: in Play and the export it shows while the pointer or the focus is inside the root and Escape closes it. Placement is a prop (a side, a
// corner or `auto`), placed by the stylesheet on the `z-tooltip` layer; the canvas draws the bubble always, under the trigger. Size is the five Midas steps (padding,
// gap, icon, typography). The leading icon is a layer made while its prop is on. The arrow is a rotated square of the bubble's fill that the stylesheet draws on the side facing the trigger (`popups[].arrow`, the `arrowSize` token); the canvas bubble has no placement, so it draws none.

/** The leading icon takes the bubble's text colour. */
const LEADING_TOKENS = { colour: 'fg', disabledColour: 'fg', size: 'iconSize' };

/** @type {TemplateSchema} */
export const TOOLTIP = {
    id: 'antd-tooltip',
    name: 'Tooltip',
    primarySlot: 'label',
    sampleProps: { label: 'Helpful contextual information.' },
    element: { tag: 'div', attrs: {}, blockClickProps: [] },
    anatomy: [
        { id: 'trigger', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center' },
        { id: 'bubble', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', startHidden: true },
        { id: 'leading', kind: 'icon', parent: 'bubble', optional: true, managed: true },
        { id: 'label', name: 'Text', kind: 'text', parent: 'bubble', optional: true, managed: true, typography: 'label', shownWhen: { prop: 'label', empty: false } },
    ],
    icons: [
        { show: 'hasLeading', slot: 'leading', component: 'leadingIcon', role: 'default', tokens: LEADING_TOKENS },
    ],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        placement: { source: 'literal', type: 'enum', options: ['top', 'top-left', 'top-right', 'bottom', 'bottom-left', 'bottom-right', 'left', 'right', 'auto'], default: 'top' },
        label: { source: 'literal', type: 'string', default: 'Helpful contextual information.', node: { key: 'label', field: 'text' } },
        hasLeading: { source: 'literal', type: 'boolean', default: false },
        leadingIcon: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { prop: 'hasLeading', is: true }, remembered: true },
    },
    slots: [
        // The trigger: anything the hint is about, a Button from the start.
        { id: 'triggerContent', name: 'Trigger', description: 'What the tooltip is about', holds: 'content', min: 1, showEmpty: true, layout: 'horizontal', parent: 'trigger', seed: [{ template: 'button', props: { label: 'Hover me' }, follow: { size: 'size' } }], seedOnCreate: true },
        // The bubble is the popup: its text and icon are layers of it.
        { id: 'bubbleBox', name: 'Bubble', description: 'The hint', holds: 'content', min: 0, showEmpty: true, layout: 'horizontal', box: 'bubble' },
    ],
    tokens: {
        fromSize: ['bg', 'fg', 'paddingX', 'paddingY', 'gap', 'radius', 'iconSize', 'arrowSize', 'labelTypography'],
    },
    tokenKinds: {
        bg: 'color', fg: 'color',
        paddingX: 'length', paddingY: 'length', gap: 'length', radius: 'length', iconSize: 'length', arrowSize: 'length',
        labelTypography: 'typography',
    },
    // Modula: brand background, on-brand text, padding 12 x 8, gap 8, radius 8. The ladder keeps md at those values.
    tokenRoles: {
        bg: 'brand',
        fg: 'bg',
        paddingX: spaceLadder([8, 10, 12, 14, 16]),
        paddingY: spaceLadder([4, 6, 8, 10, 12]),
        gap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap', 'gap-lg']),
        radius: roleLadder(['radius-xs', 'radius-sm', 'radius', 'radius-lg', 'radius-xl']),
        iconSize: roleLadder(['icon-xs', 'icon-sm', 'icon-md', 'icon-lg', 'icon-xl']),
        // Modula: arrow 8 at md.
        arrowSize: spaceLadder([6, 6, 8, 10, 10]),
        labelTypography: roleLadder(['text-xs', 'text-sm', 'text-sm', 'text-base', 'text-lg']),
    },
    persistentStates: {},
    previewStates: {},
    statePseudo: { open: '[data-open]' },
    parts: [],
    playOnly: [
        { id: 'arrow', reason: 'the arrow is drawn by the stylesheet from the bubble\'s fill on the side that faces the trigger; the canvas bubble has no placement' },
    ],
    display: {
        root: { gap: 'gap' },
        bubble: { fill: 'bg', radius: 'radius', paddingX: 'paddingX', paddingY: 'paddingY', gap: 'gap' },
        label: { fill: 'fg', typography: 'labelTypography' },
        leading: { size: 'iconSize' },
    },
    // The bubble shows while the root is hovered or focused; no press opens it.
    popups: [{ slot: 'bubbleBox', state: 'open', openOn: 'hover', placement: 'placement', layer: 'tooltip', arrow: 'arrowSize' }],
    events: [],
};
