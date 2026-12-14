import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Accordion Item (Modula WDS accordion; antd Collapse panel structure): a header (a chevron, an optional leading icon and the title) over a content box. The header is a press
// that flips `open`; the content box is a flow popup: a layer that starts hidden on the canvas (the item is closed, as in Play; the eye shows it), and in Play and the export shown only while the item is open, in place. Appearance is box (a
// bordered card) or underline (a bottom line only). The chevron sits at the end, or at the start with Flip icon. Size is the five Midas steps. The chevron turns over
// while it is open (Play and the export); Default open starts it open; Single open (the Accordion's) closes the other items when one opens (Play only).

/** The chevron is the quiet icon colour and takes the icon size. */
const CHEVRON_TOKENS = { colour: 'fg', disabledColour: 'fg-disabled', size: 'iconSize' };
const LEADING_TOKENS = { colour: 'fg', disabledColour: 'fg-disabled', size: 'iconSize' };

/** @type {TemplateSchema} */
export const ACCORDION_ITEM = {
    id: 'antd-accordion-item',
    name: 'Accordion Item',
    primarySlot: 'title',
    sampleProps: { title: 'Accordion title', content: 'Accordion content goes here.' },
    element: { tag: 'div', attrs: {}, disabledState: 'disabled', blockClickProps: [] },
    anatomy: [
        { id: 'header', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', fill: true },
        { id: 'chevronStart', kind: 'icon', parent: 'header', optional: true, managed: true },
        { id: 'leading', kind: 'icon', parent: 'header', optional: true, managed: true },
        { id: 'title', name: 'Title', kind: 'text', parent: 'header', optional: true, fill: true, managed: true, typography: 'title', shownWhen: { prop: 'title', empty: false } },
        { id: 'chevronEnd', kind: 'icon', parent: 'header', optional: true, managed: true },
        // The content: a box (the slot) holding the text; Play shows it while the item is open.
        { id: 'contentBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true, startHidden: true },
        { id: 'content', name: 'Content', kind: 'text', parent: 'contentBox', optional: true, fill: true, managed: true, typography: 'body', shownWhen: { prop: 'content', empty: false } },
    ],
    icons: [
        { show: 'chevron', placement: 'chevronPlacement', slot: 'chevronStart', component: 'chevronIconStart', role: 'chevronDown', tokens: CHEVRON_TOKENS },
        { show: 'chevron', placement: 'chevronPlacement', slot: 'chevronEnd', component: 'chevronIconEnd', role: 'chevronDown', tokens: CHEVRON_TOKENS },
        { show: 'hasIcon', slot: 'leading', component: 'icon', role: 'default', tokens: LEADING_TOKENS },
    ],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        appearance: { source: 'variable', collection: 'Appearance', modes: ['box', 'underline'], defaultMode: 'box', control: 'segmented' },
        title: { source: 'literal', type: 'string', default: 'Accordion title', node: { key: 'title', field: 'text' } },
        content: { source: 'literal', type: 'string', default: 'Accordion content goes here.', node: { key: 'content', field: 'text' } },
        hasIcon: { source: 'literal', type: 'boolean', default: false },
        icon: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { prop: 'hasIcon', is: true }, remembered: true },
        // Open at the start: Play and the export begin with the item open (the canvas starts closed).
        defaultOpen: { source: 'literal', type: 'boolean', default: false },
        // Single open: opening this item closes the other items of its box (Play; the export keeps each item's own state).
        single: { source: 'literal', type: 'boolean', default: false },
        chevron: { source: 'literal', type: 'boolean', default: true },
        // Flip icon: the chevron moves to the start of the header.
        chevronPlacement: { source: 'literal', type: 'enum', options: ['start', 'end'], labels: { start: 'Start', end: 'End' }, default: 'end', control: 'segmented', slots: { start: 'chevronStart', end: 'chevronEnd' }, visibleIf: { prop: 'chevron', is: true } },
        chevronIconStart: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { prop: 'chevron', is: true }, remembered: true },
        chevronIconEnd: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { prop: 'chevron', is: true }, remembered: true },
        disabled: { source: 'literal', type: 'boolean', default: false },
    },
    tokens: {
        fromSize: ['paddingX', 'paddingY', 'gap', 'contentGap', 'iconSize', 'titleTypography', 'bodyTypography'],
        fromAppearance: ['bg', 'border', 'borderWidth', 'borderLeftWidth', 'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'radius', 'fg', 'fgSecondary', 'fg-disabled', 'bg-disabled'],
    },
    tokenKinds: {
        paddingX: 'length', paddingY: 'length', gap: 'length', contentGap: 'length', iconSize: 'length', titleTypography: 'typography', bodyTypography: 'typography',
        bg: 'color', border: 'color', borderWidth: 'length', borderLeftWidth: 'length', borderTopWidth: 'length', borderRightWidth: 'length', borderBottomWidth: 'length', radius: 'length',
        fg: 'color', fgSecondary: 'color', 'fg-disabled': 'color', 'bg-disabled': 'color',
    },
    // Modula: header gap 10 at md; a box has a card border and radius, an underline only the bottom line.
    tokenRoles: {
        paddingX: spaceLadder([12, 14, 16, 20, 24]),
        paddingY: spaceLadder([8, 10, 12, 14, 16]),
        gap: spaceLadder([8, 8, 10, 12, 12]),
        contentGap: spaceLadder([4, 6, 8, 10, 12]),
        iconSize: roleLadder(['icon-xs', 'icon-sm', 'icon-md', 'icon-lg', 'icon-xl']),
        titleTypography: roleLadder(['text-xs-strong', 'text-sm-strong', 'text-base-strong', 'text-lg-strong', 'text-xl-strong']),
        bodyTypography: roleLadder(['text-xs', 'text-sm', 'text-sm', 'text-base', 'text-lg']),
        bg: { box: 'bg', underline: 'transparent' },
        border: 'border-secondary',
        borderWidth: 'border-width',
        borderLeftWidth: { box: 'border-width', underline: 'border-width-none' },
        borderTopWidth: { box: 'border-width', underline: 'border-width-none' },
        borderRightWidth: { box: 'border-width', underline: 'border-width-none' },
        borderBottomWidth: 'border-width',
        radius: { box: 'radius-lg', underline: 'radius-none' },
        fg: 'fg',
        fgSecondary: 'fg-secondary',
        'fg-disabled': 'fg-disabled',
        'bg-disabled': 'bg-disabled',
    },
    persistentStates: {
        disabled: { prop: 'disabled', tokens: { bg: 'bg-disabled', fg: 'fg-disabled' } },
    },
    previewStates: {},
    statePseudo: { disabled: ':disabled' },
    parts: [],
    playOnly: [],
    display: {
        root: { fill: 'bg', stroke: 'border', strokeWidth: 'borderWidth', strokeLeftWidth: 'borderLeftWidth', strokeTopWidth: 'borderTopWidth', strokeRightWidth: 'borderRightWidth', strokeBottomWidth: 'borderBottomWidth', radius: 'radius', paddingX: 'paddingX', paddingY: 'paddingY', gap: 'contentGap' },
        header: { gap: 'gap' },
        title: { fill: 'fg', typography: 'titleTypography' },
        content: { fill: 'fgSecondary', typography: 'bodyTypography' },
        chevronStart: { size: 'iconSize' },
        chevronEnd: { size: 'iconSize' },
        leading: { size: 'iconSize' },
    },
    // The header's press flips `open`; the content box is the flow popup it shows (in place, never placed).
    press: [{ slot: 'header', toggleState: 'open', initial: 'defaultOpen', exclusive: 'single' }],
    popups: [{ slot: 'body', state: 'open', flow: true, turn: ['chevronStart', 'chevronEnd'] }],
    slots: [{ id: 'body', name: 'Content', description: 'The content of the item: anything', holds: 'content', min: 0, showEmpty: true, fill: true, layout: 'vertical', box: 'contentBox' }],
    events: [],
};
