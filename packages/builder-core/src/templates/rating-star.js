import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Rating Star (Modula WDS rating): one star of a Rating, a single icon that is the warning colour while it is filled and the quiet disabled colour while it is empty. The
// Rating sets Filled by place (its value); the star itself has no text. Size is the five Midas steps (the star's size). Ant Design structure only.

/** The star's colour follows Filled (a persistent state swaps the `fg` token). */
const STAR_TOKENS = { colour: 'fg', disabledColour: 'fg', size: 'iconSize' };

/** @type {TemplateSchema} */
export const RATING_STAR = {
    id: 'antd-rating-star',
    name: 'Rating Star',
    // The one icon is on every instance: there is no switch and no text.
    element: { tag: 'span', attrs: {}, blockClickProps: [] },
    anatomy: [{ id: 'star', kind: 'icon', managed: true, alwaysVisible: true }],
    icons: [{ slot: 'star', component: 'icon', role: 'star', label: 'Star', tokens: STAR_TOKENS }],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'center',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        icon: { source: 'literal', type: 'iconComponent', default: null },
        filled: { source: 'literal', type: 'boolean', default: false },
        // The pointer is over this star or a later one (Play): it shows as filled, previewing the rating a click would give.
        preview: { source: 'literal', type: 'boolean', default: false },
    },
    // Modula: star 20 at md, warning when filled, disabled when empty.
    tokens: { fromSize: ['iconSize', 'fg', 'fg-filled'] },
    tokenKinds: { iconSize: 'length', fg: 'color', 'fg-filled': 'color' },
    tokenRoles: {
        iconSize: roleLadder(['icon-sm', 'icon-md', 'icon-lg', 'icon-xl', 'icon-xl']),
        fg: 'fg-disabled',
        'fg-filled': 'preset-warning-solid',
    },
    persistentStates: { filled: { prop: 'filled', tokens: { fg: 'fg-filled' } }, preview: { prop: 'preview', tokens: { fg: 'fg-filled' } } },
    previewStates: {},
    statePseudo: { filled: '[data-filled]', preview: '[data-fill-preview]' },
    parts: [],
    playOnly: [],
    display: { star: { size: 'iconSize' } },
    events: [],
};
