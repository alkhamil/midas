import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';
import { CLOSE_TOKENS, TYPE_GLYPH, TYPE_ICON_TOKENS, TYPES, typeRoles } from './alert.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Toast (antd message / notification): a floating box with a type icon, a title, an optional description, an optional action (a Button) and a close.
// The layers are Alert's: each optional layer is made while its prop is on and removed while it is off. Type and Size are Alert's; the box has no border
// and a lift shadow (the Card hover shadow). Its placement (top, bottom, corners) and its duration (auto close) are Play behaviour that the engine does not
// express yet, so the template has no prop for them. Ant Design structure only.

/** @type {TemplateSchema} */
export const TOAST = {
    id: 'antd-toast',
    name: 'Toast',
    primarySlot: 'label',
    sampleProps: { label: 'Toast message' },
    // A floating message: a status landmark, no disabled state.
    element: { tag: 'div', attrs: { role: 'status' }, blockClickProps: [] },
    anatomy: [
        { id: 'icon', kind: 'icon', optional: true, managed: true },
        { id: 'content', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true },
        { id: 'label', name: 'Title', kind: 'text', parent: 'content', optional: true, managed: true, typography: 'label', shownWhen: { prop: 'label', empty: false } },
        { id: 'description', kind: 'text', parent: 'content', optional: true, managed: true, fill: true, typography: 'description', shownWhen: { prop: 'description', is: true } },
        { id: 'actionBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', managed: true, shownWhen: { prop: 'action', is: true } },
        { id: 'closer', kind: 'frame', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', managed: true, shownWhen: { prop: 'closable', is: true } },
        { id: 'close', kind: 'icon', parent: 'closer', optional: true, managed: true },
    ],
    icons: [
        { show: 'iconShown', slot: 'icon', component: 'icon', role: TYPE_GLYPH, tokens: TYPE_ICON_TOKENS },
        { show: 'closable', slot: 'close', component: 'closeIcon', role: 'close', tokens: CLOSE_TOKENS },
    ],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    // 384 on the canvas, a raw value the designer sets, like Alert's width.
    rootWidth: 384,
    props: {
        type: { source: 'variable', collection: 'Type', modes: TYPES, defaultMode: 'info' },
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        showIcon: { source: 'literal', type: 'boolean', default: true },
        iconShown: { source: 'literal', type: 'boolean', default: true, derived: { when: { prop: 'showIcon', is: true } } },
        icon: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { prop: 'iconShown', is: true }, remembered: true },
        label: { source: 'literal', type: 'string', default: 'Toast message', node: { key: 'label', field: 'text' } },
        // With a description the icon and the close align to the first line, else the row is centred.
        description: { source: 'literal', type: 'boolean', default: false, node: { key: 'root', field: 'counterAlign' } },
        descriptionText: { source: 'literal', type: 'string', default: 'Additional description for this message.', node: { key: 'description', field: 'text' }, visibleIf: { prop: 'description', is: true }, remembered: true },
        action: { source: 'literal', type: 'boolean', default: false },
        closable: { source: 'literal', type: 'boolean', default: true },
        closeIcon: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { prop: 'closable', is: true }, remembered: true },
    },
    // The action is a Button in the box below, a layer only while the `action` prop is on (the same slot as Alert's).
    slots: [{ id: 'actionButton', name: 'Action', description: 'A Button shown after the message', holds: 'instance', min: 0, max: 1, accepts: ['button'], onlyAccepts: true, showEmpty: true, layout: 'horizontal', parent: 'actionBox', seed: [{ template: 'button', props: { label: 'Action' }, follow: { size: 'size' } }] }],
    tokens: {
        fromType: ['bg', 'icon', 'fg', 'fgSecondary'],
        fromSize: ['paddingX', 'paddingY', 'gap', 'contentGap', 'radius', 'shadow', 'iconSize', 'closeSize', 'labelTypography', 'descriptionTypography'],
    },
    tokenKinds: {
        bg: 'color', icon: 'color', fg: 'color', fgSecondary: 'color',
        paddingX: 'length', paddingY: 'length', gap: 'length', contentGap: 'length', radius: 'length',
        shadow: 'effect', iconSize: 'length', closeSize: 'length',
        labelTypography: 'typography', descriptionTypography: 'typography',
    },
    tokenRoles: {
        bg: typeRoles('subtle'),
        icon: typeRoles('solid'),
        fg: 'fg',
        fgSecondary: 'fg-secondary',
        paddingY: spaceLadder([8, 8, 10, 12, 14]),
        paddingX: spaceLadder([12, 12, 14, 16, 20]),
        gap: spaceLadder([8, 8, 10, 12, 14]),
        contentGap: spaceLadder([4, 4, 6, 8, 10]),
        radius: roleLadder(['radius-sm', 'radius', 'radius', 'radius-lg', 'radius-lg']),
        shadow: 'shadow-card-hover',
        iconSize: roleLadder(['icon-xs', 'icon-sm', 'icon-md', 'icon-lg', 'icon-xl']),
        closeSize: spaceLadder([10, 12, 12, 14, 16]),
        labelTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-lg', 'text-xl']),
        descriptionTypography: roleLadder(['text-xs', 'text-sm', 'text-base', 'text-lg', 'text-xl']),
    },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    press: [{ slot: 'closer', dismiss: true }],
    // No border: the lift shadow alone sets the box apart from the page.
    display: {
        root: { fill: 'bg', radius: 'radius', shadow: 'shadow', paddingX: 'paddingX', paddingY: 'paddingY', gap: 'gap' },
        content: { gap: 'contentGap' },
        label: { fill: 'fg', typography: 'labelTypography' },
        description: { fill: 'fgSecondary', typography: 'descriptionTypography' },
        icon: { size: 'iconSize' },
        close: { size: 'closeSize' },
    },
    events: [],
};
