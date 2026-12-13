import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Drawer (Modula WDS drawer; antd Drawer structure): a side panel of a header (the title and a close icon), a body (a content slot: anything) and a footer (Buttons in a slot).
// Size is the five Midas steps (padding, gap, icon, typography). The close and the footer are layers made while their props are on, never hidden. The panel is 400 wide
// (Modula's md); the Width prop sets 320, 400 or 480. Opening and closing it, its backdrop and a click outside are the overlay's (Prototype); Escape is `closeOnEsc`
// (`dismissKey`), as the Dialog's. It slides in from the right over the Motion tokens.

/** The close is a quiet icon that darkens on hover (Play and the export only). */
const CLOSE_TOKENS = { colour: 'fgSecondary', disabledColour: 'fgSecondary', size: 'closeSize', hoverColour: 'fg' };

/** @type {TemplateSchema} */
export const DRAWER = {
    id: 'antd-drawer',
    name: 'Drawer',
    primarySlot: 'title',
    sampleProps: { title: 'Drawer title' },
    // A container of its own: the dialog landmark, no disabled state.
    element: { tag: 'div', attrs: { role: 'dialog' }, blockClickProps: [] },
    anatomy: [
        { id: 'header', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'center', fill: true },
        { id: 'title', name: 'Title', kind: 'text', parent: 'header', optional: true, fill: true, managed: true, typography: 'title', shownWhen: { prop: 'title', empty: false } },
        // The close is an icon in a box of its own: the dismiss press takes the box out.
        { id: 'closer', kind: 'frame', parent: 'header', layout: 'horizontal', primaryAlign: 'center', counterAlign: 'center', managed: true, shownWhen: { prop: 'closable', is: true } },
        { id: 'close', kind: 'icon', parent: 'closer', optional: true, managed: true },
        // The body fills the room between the header and the footer.
        { id: 'bodyBox', kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true },
        { id: 'footer', kind: 'frame', layout: 'horizontal', primaryAlign: 'end', counterAlign: 'center', fill: true, managed: true, shownWhen: { prop: 'footer', is: true } },
        { id: 'footerBox', kind: 'frame', parent: 'footer', layout: 'horizontal', primaryAlign: 'end', counterAlign: 'center' },
    ],
    icons: [
        { show: 'closable', slot: 'close', component: 'closeIcon', role: 'close', tokens: CLOSE_TOKENS },
    ],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    // 400 on the canvas at bind (Modula's md panel); the width prop sets 320, 400 or 480 after that.
    rootWidth: 400,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        title: { source: 'literal', type: 'string', default: 'Drawer title', node: { key: 'title', field: 'text' } },
        // Modula's panel width: small 320, medium 400, large 480. The prop writes the root's width; the designer may still set any width on the node.
        width: { source: 'literal', type: 'enum', options: ['sm', 'md', 'lg'], labels: { sm: 'Small', md: 'Medium', lg: 'Large' }, default: 'md', control: 'segmented', node: { key: 'root', field: 'width', values: { sm: 320, md: 400, lg: 480 } } },
        closable: { source: 'literal', type: 'boolean', default: true },
        closeIcon: { source: 'literal', type: 'iconComponent', default: null, visibleIf: { prop: 'closable', is: true }, remembered: true },
        closeOnEsc: { source: 'literal', type: 'boolean', default: true },
        footer: { source: 'literal', type: 'boolean', default: true },
    },
    slots: [
        { id: 'body', name: 'Body', description: 'The content of the drawer: anything', holds: 'content', min: 0, showEmpty: true, fill: true, layout: 'vertical', box: 'bodyBox' },
        { id: 'footerContent', name: 'Footer', description: 'Buttons at the end of the footer', holds: 'instance', min: 0, max: 2, accepts: ['button'], onlyAccepts: true, showEmpty: true, layout: 'horizontal', box: 'footerBox', seed: [{ template: 'button', props: { label: 'OK' }, follow: { size: 'size' } }] },
    ],
    tokens: {
        fromSize: ['bg', 'fg', 'fgSecondary', 'border', 'borderWidth', 'shadow', 'padding', 'gap', 'closeSize', 'titleTypography'],
    },
    tokenKinds: {
        bg: 'color', fg: 'color', fgSecondary: 'color', border: 'color', shadow: 'effect',
        borderWidth: 'length', padding: 'length', gap: 'length', closeSize: 'length',
        titleTypography: 'typography',
    },
    // Modula: header padding 20, section gap 8 at md (the gap grows with Size). Square corners: the panel sits against the window edge.
    tokenRoles: {
        bg: 'bg',
        fg: 'fg',
        fgSecondary: 'fg-secondary',
        border: 'border-secondary',
        borderWidth: 'border-width',
        shadow: 'shadow-float',
        padding: spaceLadder([16, 20, 20, 24, 28]),
        gap: spaceLadder([4, 6, 8, 10, 10]),
        closeSize: roleLadder(['icon-sm', 'icon-md', 'icon-md', 'icon-lg', 'icon-xl']),
        titleTypography: roleLadder(['text-sm-strong', 'text-base-strong', 'text-base-strong', 'text-lg-strong', 'text-xl-strong']),
    },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    press: [{ slot: 'closer', dismiss: true }],
    // The panel slides in from the right and out again when dismissed, over the global Motion tokens (transform only; the canvas is static).
    motion: {
        enter: { duration: 'var(--motion-duration-slow)', timing: 'var(--motion-easing-out)', from: { transform: 'translateX(100%)' } },
        exit: { duration: 'var(--motion-duration-slow)', timing: 'var(--motion-easing-out)', to: { transform: 'translateX(100%)' } },
    },
    dismissKey: { key: 'Escape', prop: 'closeOnEsc' },
    display: {
        root: { fill: 'bg', stroke: 'border', strokeWidth: 'borderWidth', shadow: 'shadow', paddingX: 'padding', paddingY: 'padding', gap: 'gap' },
        header: { gap: 'gap' },
        footerBox: { gap: 'gap' },
        title: { fill: 'fg', typography: 'titleTypography' },
        close: { size: 'closeSize' },
    },
    events: [],
};
