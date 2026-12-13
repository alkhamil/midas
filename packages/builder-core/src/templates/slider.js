import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Slider (Modula WDS slider): a rail with a filled part and a ringed thumb; Range adds a second thumb and a lead space before the first. The layers are frames in one row
// (lead, first thumb, fill, thumb); the node model has no percentage width, so the studio writes the lead's and the fill's width as px from the value and the rail's width
// (`ratio`, ratio.js), and the export writes the same share as a custom property. Size sets the rail's height and the thumb. Disabled mutes everything; Active is the pressed
// look (a preview state). In Play a drag on the rail sets the value in whole Steps (a range moves the nearer thumb), the arrow keys, Page Up and Down, Home and End step it, and Shift moves a range's first thumb (slider-play.js); the export draws the value.

/** @type {TemplateSchema} */
export const SLIDER = {
    id: 'antd-slider',
    name: 'Slider',
    element: { tag: 'div', attrs: { role: 'slider' }, disabledState: 'disabled', blockClickProps: [] },
    anatomy: [
        { id: 'lead', kind: 'frame', layout: 'none', managed: true, shownWhen: { prop: 'range', is: true } },
        { id: 'thumbStart', kind: 'frame', layout: 'none', managed: true, shownWhen: { prop: 'range', is: true } },
        { id: 'fill', kind: 'frame', layout: 'none' },
        { id: 'thumb', kind: 'frame', layout: 'none' },
    ],
    icons: [],
    rootLayout: 'horizontal',
    rootAlign: 'center',
    rootPrimaryAlign: 'start',
    // 240 on the canvas: the rail's width is the designer's.
    rootWidth: 240,
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        min: { source: 'literal', type: 'number', default: 0 },
        max: { source: 'literal', type: 'number', default: 100 },
        // A step is a whole number of the scale: the value moves in whole steps from the minimum (a drag or a key).
        step: { source: 'literal', type: 'number', default: 1 },
        value: { source: 'literal', type: 'number', default: 40 },
        range: { source: 'literal', type: 'boolean', default: false },
        start: { source: 'literal', type: 'number', default: 20, visibleIf: { prop: 'range', is: true } },
        disabled: { source: 'literal', type: 'boolean', default: false },
    },
    // The share a layer covers is written as its width: the lead from the minimum to the first thumb, the fill from the first thumb (the minimum when single) to the value.
    // Play: the scale and the layers a drag and the keys move (slider-play.js; the parts are lead, first thumb, fill, thumb, in that order).
    slider: { min: 'min', max: 'max', step: 'step', value: 'value', start: 'start', range: 'range', parts: ['lead', 'thumbStart', 'fill', 'thumb'] },
    ratio: { min: 'min', max: 'max', thumb: 'thumb', double: 'range', layers: [{ layer: 'lead', to: 'start' }, { layer: 'fill', to: 'value', from: 'start', fromIf: 'range' }] },
    tokens: {
        fromSize: ['trackHeight', 'thumbSize', 'track', 'fill', 'fill-active', 'fill-disabled', 'thumb-bg', 'thumb-border', 'thumb-border-active', 'thumb-border-disabled', 'track-disabled'],
    },
    tokenKinds: {
        trackHeight: 'length', thumbSize: 'length',
        track: 'color', fill: 'color', 'fill-active': 'color', 'fill-disabled': 'color', 'thumb-bg': 'color', 'thumb-border': 'color', 'thumb-border-active': 'color', 'thumb-border-disabled': 'color', 'track-disabled': 'color',
    },
    // Modula: track 6, thumb 20 at md; the track is the stroke grey, the fill and the thumb border the brand.
    tokenRoles: {
        trackHeight: spaceLadder([4, 4, 6, 8, 10]),
        thumbSize: spaceLadder([14, 16, 20, 24, 28]),
        track: 'border',
        fill: 'brand',
        'fill-active': 'brand-active',
        'fill-disabled': 'fg-disabled',
        'thumb-bg': 'bg',
        'thumb-border': 'brand',
        'thumb-border-active': 'brand-active',
        'thumb-border-disabled': 'fg-disabled',
        'track-disabled': 'bg-disabled',
    },
    persistentStates: {
        disabled: { prop: 'disabled', tokens: { track: 'track-disabled', fill: 'fill-disabled', 'thumb-border': 'thumb-border-disabled' } },
    },
    previewStates: {
        active: { fill: 'fill-active', 'thumb-border': 'thumb-border-active' },
    },
    statePseudo: { disabled: ':disabled', active: ':active' },
    parts: [],
    playOnly: [
        { id: 'active', reason: 'pointer state; the canvas shows the rest state and the Preview panel shows the pressed look' },
    ],
    display: {
        root: { fill: 'track', radius: 'trackHeight', height: 'trackHeight' },
        fill: { fill: 'fill', radius: 'trackHeight', height: 'trackHeight' },
        thumb: { fill: 'thumb-bg', stroke: 'thumb-border', strokeWidth: 'trackHeight', radius: 'thumbSize', size: 'thumbSize' },
        thumbStart: { fill: 'thumb-bg', stroke: 'thumb-border', strokeWidth: 'trackHeight', radius: 'thumbSize', size: 'thumbSize' },
        lead: { height: 'trackHeight' },
    },
    events: [],
};
