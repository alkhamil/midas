/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Layout (antd Layout): the page shell, only four slots: the header across the top, a row with the sider (a Menu) and the content, and the footer across the bottom.
// Each slot takes its own template (Header, Menu, Content, Footer) and starts with one; the header, the sider and the footer are shown by a switch (a hidden one has
// no layer). The Layout has no style and no Size of its own: every look is its parts'. Ant Design structure only: no collapsing sider.

/** A part of the shell: a container that exists while its switch is on. */
const container = (id, prop, extra = {}) => ({ id, kind: 'frame', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', managed: true, shownWhen: { prop, is: true }, ...extra });
/** The slot of a part: one instance of its own template, seeded when the instance is created; it fills its container's width. */
const part = (id, name, template, parent, extra = {}) => ({
    id, name, description: `The ${name}`, holds: 'instance', accepts: [template], onlyAccepts: true, min: 0, max: 1, showEmpty: true, layout: 'vertical', fill: true, fillCounter: true, parent, seed: [{ template }], seedOnCreate: true, ...extra,
});

/** @type {TemplateSchema} */
export const LAYOUT = {
    id: 'antd-layout',
    name: 'Layout',
    element: { tag: 'div', attrs: {}, blockClickProps: [] },
    anatomy: [
        container('headerBox', 'hasHeader', { fill: true }),
        { id: 'bodyBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'start', fill: true },
        container('siderBox', 'hasSider', { parent: 'bodyBox' }),
        { id: 'mainBox', kind: 'frame', parent: 'bodyBox', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', fill: true },
        container('footerBox', 'hasFooter', { fill: true }),
    ],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    rootWidth: 1200,
    props: {
        hasHeader: { source: 'literal', type: 'boolean', default: true },
        hasSider: { source: 'literal', type: 'boolean', default: true },
        hasFooter: { source: 'literal', type: 'boolean', default: true },
    },
    slots: [
        part('header', 'Header', 'antd-header', 'headerBox', { shownWhen: { prop: 'hasHeader', is: true } }),
        part('sider', 'Sider', 'antd-menu', 'siderBox', { shownWhen: { prop: 'hasSider', is: true }, fillCounter: false }),
        part('content', 'Content', 'antd-content', 'mainBox'),
        part('footer', 'Footer', 'antd-footer', 'footerBox', { shownWhen: { prop: 'hasFooter', is: true } }),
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
