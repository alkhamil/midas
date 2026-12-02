import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';
import { ICON_DEFS, ICON_DISPLAY, ICON_END, ICON_PROPS, ICON_START } from './icon-slots.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Tab (antd Tabs item): one tab in a Tabs' row, a label over an indicator. An optional icon sits before or after the label, in the same row. Variant is underline only (a bar under the label, brand when the tab is
// active). Type is normal or card: the card's border, fill and radius are its modes, so the canvas and Play draw them from the variable (its padding stays a persistent state, by Size). Active is exclusive in its box: a click in Play, or turning it on in the Behavior tab,
// turns it off on the other tabs (the toggle's `exclusive`). Size is the one variable dimension besides Variant and Type. Ant Design structure only.

/** The close is quiet and darkens on hover (Play and the export only). */
const CLOSE_TOKENS = { colour: 'fg', disabledColour: 'fg', size: 'iconSize', hoverColour: 'fg-hover' };

/** @type {TemplateSchema} */
export const TAB = {
    id: 'antd-tab',
    name: 'Tab',
    primarySlot: 'label',
    sampleProps: { label: 'Tab' },
    // A tab is a button-like element in a tablist (role tab); its selected state is aria-selected (the toggle's `aria`).
    element: { tag: 'div', attrs: { role: 'tab' }, disabledState: 'disabled', blockClickProps: [] },
    anatomy: [
        // The icon and the label share one row; the indicator sits under the row.
        { id: 'row', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center' },
        { ...ICON_START, parent: 'row' },
        { id: 'label', kind: 'text', optional: true, managed: true, parent: 'row', typography: 'text', shownWhen: { prop: 'label', empty: false } },
        { ...ICON_END, parent: 'row' },
        // The close is an icon in a box of its own, after the label: the dismiss press takes the tab's box out (Play).
        { id: 'closer', kind: 'frame', parent: 'row', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', managed: true, shownWhen: { prop: 'closable', is: true } },
        { id: 'close', kind: 'icon', parent: 'closer', optional: true, managed: true },
        // The indicator is a bar in its own box, which spans the tab: the box's align places the bar (start, centre or end) when it has a width.
        { id: 'indicatorBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', fill: true, managed: true, shownWhen: { prop: 'showIndicator', is: true } },
        { id: 'indicator', kind: 'frame', parent: 'indicatorBox', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', fill: true },
    ],
    icons: [...ICON_DEFS, { show: 'closable', slot: 'close', component: 'closeIcon', role: 'close', tokens: CLOSE_TOKENS }],
    rootLayout: 'vertical',
    rootAlign: 'center',
    rootPrimaryAlign: 'center',
    // Last on top: the bar (after the row) paints over the row's border.
    rootReverseZ: false,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        variant: { source: 'variable', collection: 'Variant', modes: ['underline'], defaultMode: 'underline' },
        // Type: normal, or card (the Tabs sets it and its tabs follow).
        type: { source: 'variable', collection: 'Type', modes: ['normal', 'card'], defaultMode: 'normal' },
        label: { source: 'literal', type: 'string', default: 'Tab', node: { key: 'label', field: 'text' } },
        ...ICON_PROPS,
        closable: { source: 'literal', type: 'boolean', default: false },
        closeIcon: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { prop: 'closable', is: true }, remembered: true },
        // The indicator's width (px, used while Fixed is on) and its align: the Tabs sets them and its tabs follow.
        indicatorWidth: { source: 'literal', type: 'number', default: 24, node: { key: 'indicator', field: 'width' } },
        indicatorAlign: { source: 'literal', type: 'enum', options: ['start', 'center', 'end'], default: 'center', node: { key: 'indicatorBox', field: 'primaryAlign', values: { start: 'start', center: 'center', end: 'end' } } },
        // The indicator's switch: off, the bar is not drawn (the Tabs sets it and its tabs follow).
        showIndicator: { source: 'literal', type: 'boolean', default: true },
        // Fixed takes the width; off, the indicator fills the tab (written after the width, so it wins).
        indicatorFixed: { source: 'literal', type: 'boolean', default: false, node: { key: 'indicator', field: 'widthSizing', values: { true: 'fixed', false: 'fill' } } },
        // Tab has no loading state, so the placement shows with the icon only.
        iconPlacement: { ...ICON_PROPS.iconPlacement, visibleIf: { prop: 'hasIcon', is: true } },
        active: { source: 'literal', type: 'boolean', default: false },
        disabled: { source: 'literal', type: 'boolean', default: false },
        // Card: the card's padding (by Size) and the label's centring follow this prop; the card's look is the Type mode.
        card: { source: 'literal', type: 'boolean', default: false, node: { key: 'row', field: 'primaryAlign', values: { true: 'center', false: 'start' } } },
        cardActive: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'card', is: true }, { prop: 'active', is: true }] } } },
    },
    tokens: {
        fromSize: ['textTypography', 'paddingX', 'paddingXCard', 'paddingY', 'paddingYCard', 'gap', 'gapRoot', 'iconSize', 'borderWidth'],
        fromVariant: ['bg-hover', 'fg', 'fg-hover', 'fg-active', 'fg-disabled', 'indicator', 'indicator-active'],
        // The fills and borders a persistent state swaps (active, card active) are Type tokens: a state's token must sit in the same collection as its base.
        fromType: ['bg', 'bg-active', 'bgCardActive', 'border', 'borderBottom','borderLeftWidth', 'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'radiusTopLeft', 'radiusTopRight', 'radiusBottomLeft', 'radiusBottomRight', 'borderBottomWidthActive', 'indicatorHeight'],
    },
    tokenKinds: {
        textTypography: 'typography', paddingX: 'length', paddingXCard: 'length', paddingY: 'length', paddingYCard: 'length', gap: 'length', gapRoot: 'length', iconSize: 'length', indicatorHeight: 'length',
        radiusTopLeft: 'length', radiusTopRight: 'length', radiusBottomLeft: 'length', radiusBottomRight: 'length',
        borderLeftWidth: 'length', borderTopWidth: 'length', borderRightWidth: 'length', borderBottomWidth: 'length', borderBottomWidthActive: 'length', borderWidth: 'length',
        bg: 'color', 'bg-hover': 'color', 'bg-active': 'color', bgCardActive: 'color', border: 'color', borderBottom: 'color', fg: 'color', 'fg-hover': 'color', 'fg-active': 'color', 'fg-disabled': 'color', indicator: 'color', 'indicator-active': 'color',
    },
    tokenRoles: {
        // The same type ladder as Button's label: the Size steps are the font size.
        textTypography: { xs: 'text-xs', sm: 'text-sm', md: 'text-base', lg: 'text-lg', xl: 'text-xl', default: 'text-base' },
        // Card padding: antd's card padding (8 across at sm, 16 at md and up; 4 and 8 down, paddingY lg is 12 here, antd 11). Normal has none across.
        paddingX: 'padding-none',
        paddingXCard: spaceLadder([8, 8, 16, 16, 16]),
        paddingYCard: spaceLadder([4, 4, 8, 8, 12]),
        // The Type modes: a card has antd's border, fill and top radius; normal (the line tab) has none, and a card's ink bar is zero high.
        bg: { normal: 'transparent', card: 'bg-subtle' },
        border: { normal: 'transparent', card: 'border-secondary' },
        // Each side and corner is its own variable: a card has a 1px left, top and right border, no bottom border, and rounds its top two corners.
        borderLeftWidth: { normal: 'border-width-none', card: 'border-width' },
        borderTopWidth: { normal: 'border-width-none', card: 'border-width' },
        borderRightWidth: { normal: 'border-width-none', card: 'border-width' },
        radiusTopLeft: { normal: 'radius-none', card: 'radius-lg' },
        radiusTopRight: { normal: 'radius-none', card: 'radius-lg' },
        radiusBottomLeft: { normal: 'radius-none', card: 'radius-none' },
        radiusBottomRight: { normal: 'radius-none', card: 'radius-none' },
        // The bar shows in both types (a card's bar sits at its bottom edge, over the baseline): the same height in each, 2px.
        indicatorHeight: 'tab-indicator-height',
        // The root's gap: -2, so the bar overlaps the row's bottom edge.
        gapRoot: 'gap-overlap-tab',
        // The bottom edge has no width in either mode: a card's bottom is the baseline's line, and the active one joins the content.
        // A card's bottom edge is its baseline's line (1px) while the tab is inactive; Active swaps it for the zero width (borderBottomWidthActive).
        borderBottomWidth: { normal: 'border-width-none', card: 'border-width' },
        borderBottomWidthActive: 'border-width-none',
        // The root's own stroke width is 1 in every mode: the sides (above) decide which edges show, the width makes the stroke exist.
        borderWidth: 'border-width',
        bgCardActive: 'bg',
        // The bottom edge is the border colour; only Active takes it away (antd's active card joins the content). Line has no border width, so it does not show.
        borderBottom: 'border-secondary',
        paddingY: spaceLadder([8, 8, 12, 12, 16]),
        gap: roleLadder(['gap-xs', 'gap-sm', 'gap', 'gap-lg', 'gap-xl']),
        iconSize: roleLadder(['icon-xs', 'icon-sm', 'icon-md', 'icon-lg', 'icon-xl']),
        'bg-hover': 'transparent',
        'bg-active': 'transparent',
        fg: 'fg-secondary',
        'fg-hover': 'fg',
        'fg-active': 'brand',
        'fg-disabled': 'fg-disabled',
        indicator: 'transparent',
        'indicator-active': 'brand',
    },
    // Active takes the brand text and the brand indicator; disabled is declared last, so it wins over active.
    // Card's padding is a persistent state (by Size); its border, fill, radius and ink bar are the Type mode. shortcut: a card's active bottom
    // border (antd hides it) is still drawn: one border colour per tab, no per-side colour token yet.
    persistentStates: {
        card: { prop: 'card', tokens: { paddingX: 'paddingXCard', paddingY: 'paddingYCard' } },
        active: { prop: 'active', tokens: { fg: 'fg-active', indicator: 'indicator-active', bg: 'bg-active', borderBottom: 'bg', borderBottomWidth: 'borderBottomWidthActive' } },
        disabled: { prop: 'disabled', tokens: { fg: 'fg-disabled' } },
        // Active card: its own fill, over Card's and Active's (its selector has two attributes, so it wins by specificity, not by order).
        cardActive: { prop: 'cardActive', tokens: { bg: 'bgCardActive' } },
    },
    previewStates: {
        hover: { fg: 'fg-hover', bg: 'bg-hover' },
    },
    statePseudo: { card: '[data-card]', active: '[data-active]', cardActive: '[data-card-active]', disabled: ':disabled', hover: ':hover' },
    // One of the tabs is the selected one: a click selects this tab and deselects the others in its box (Play), the way the Behavior tab's toggle does.
    // Closing takes the tab out of the bar (Play); the canvas keeps it.
    press: [{ slot: 'closer', dismiss: true }],
    toggle: { prop: 'active', once: true, exclusive: true, aria: 'selected', slide: 'indicator' },
    cursor: [{ value: 'pointer' }],
    parts: [],
    playOnly: [
        { id: 'hover', reason: 'pointer state; the canvas shows the rest state and the Preview panel shows hover' },
    ],
    display: {
        // antd's line tab: the row holds the padding (across and up and down), and the bar spans the whole tab at its bottom edge (on the baseline).
        // The bar overlaps the row's bottom edge (the root's gap is -2), so the bar is drawn over the tab's box.
        root: { gap: 'gapRoot' },
        // The tab box is the row: its fill, border and corners are the row's, and its padding is the row's.
        row: {
            gap: 'gap', paddingX: 'paddingX', paddingY: 'paddingY', fill: 'bg', stroke: 'border', strokeBottom: 'borderBottom',
            strokeWidth: 'borderWidth', strokeLeftWidth: 'borderLeftWidth', strokeTopWidth: 'borderTopWidth', strokeRightWidth: 'borderRightWidth', strokeBottomWidth: 'borderBottomWidth',
            radiusTopLeft: 'radiusTopLeft', radiusTopRight: 'radiusTopRight', radiusBottomLeft: 'radiusBottomLeft', radiusBottomRight: 'radiusBottomRight',
        },
        label: { fill: 'fg', typography: 'textTypography' },
        ...ICON_DISPLAY,
        indicator: { fill: 'indicator', height: 'indicatorHeight' },
        close: { size: 'iconSize' },
    },
    events: [],
};
