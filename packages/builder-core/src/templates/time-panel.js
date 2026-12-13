import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Time Panel (Modula WDS time picker panel): three columns of Time Options (hours 00 to 23, minutes and seconds 00 to 59) and, under them, the actions (Now and OK, Buttons).
// Each column is a numbered count box: its options are labelled by place, one is selected (exclusive in its column), and its height is fixed and clipped, so a long column shows
// part of its numbers. In Play a pick writes `HH:mm:ss` into the field the panel sits in, Now picks the current time and OK closes the popup (time-play.js).
// Size sets the column height, the padding and the divider. Not built: scrolling a column to its selection, and a column's keys.

/** @type {TemplateSchema} */
export const TIME_PANEL = {
    id: 'antd-time-panel',
    name: 'Time Panel',
    element: { tag: 'div', attrs: { role: 'group', 'data-time-panel': '' }, blockClickProps: [] },
    anatomy: [
        { id: 'columns', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'start' },
        { id: 'hoursBox', kind: 'frame', parent: 'columns', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', clip: true },
        { id: 'minutesBox', kind: 'frame', parent: 'columns', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', clip: true },
        { id: 'secondsBox', kind: 'frame', parent: 'columns', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', clip: true },
        { id: 'actionsBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'end', counterAlign: 'center', fill: true },
    ],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        hours: { source: 'literal', type: 'number', default: 24 },
        minutes: { source: 'literal', type: 'number', default: 60 },
        seconds: { source: 'literal', type: 'number', default: 60 },
    },
    slots: [
        { id: 'hoursList', name: 'Hour', description: 'The hours', holds: 'instance', accepts: ['antd-time-option'], onlyAccepts: true, min: 1, showEmpty: true, layout: 'vertical', box: 'hoursBox', seed: [{ template: 'antd-time-option', follow: { size: 'size' } }], count: 'hours', numbered: { pad: 2 }, selected: 'selected' },
        { id: 'minutesList', name: 'Minute', description: 'The minutes', holds: 'instance', accepts: ['antd-time-option'], onlyAccepts: true, min: 1, showEmpty: true, layout: 'vertical', box: 'minutesBox', seed: [{ template: 'antd-time-option', follow: { size: 'size' } }], count: 'minutes', numbered: { pad: 2 }, selected: 'selected' },
        { id: 'secondsList', name: 'Second', description: 'The seconds', holds: 'instance', accepts: ['antd-time-option'], onlyAccepts: true, min: 1, showEmpty: true, layout: 'vertical', box: 'secondsBox', seed: [{ template: 'antd-time-option', follow: { size: 'size' } }], count: 'seconds', numbered: { pad: 2 }, selected: 'selected' },
        // Now and OK: two Buttons, in that order (Now picks the current time, OK closes the popup).
        { id: 'actions', name: 'Action', description: 'Now and OK', holds: 'instance', accepts: ['button'], onlyAccepts: true, min: 0, max: 3, showEmpty: true, layout: 'horizontal', box: 'actionsBox', seed: [{ template: 'button', props: { label: 'Now' }, follow: { size: 'size' } }, { template: 'button', props: { label: 'OK' }, follow: { size: 'size' } }] },
    ],
    // Play reads the three columns and the actions by these classes.
    timePanel: { columns: ['hoursBox', 'minutesBox', 'secondsBox'], actions: 'actionsBox' },
    tokens: { fromSize: ['bg', 'border', 'borderWidth', 'radius', 'columnHeight', 'columnWidth', 'padding', 'gap'] },
    tokenKinds: { bg: 'color', border: 'color', borderWidth: 'length', radius: 'length', columnHeight: 'length', columnWidth: 'length', padding: 'length', gap: 'length' },
    tokenRoles: {
        bg: 'bg',
        border: 'border-secondary',
        borderWidth: 'border-width',
        radius: roleLadder(['radius-sm', 'radius', 'radius-lg', 'radius-lg', 'radius-xl']),
        // A column shows a few of its options: the rest is clipped.
        columnHeight: spaceLadder([96, 200, 200, 200, 200]),
        columnWidth: spaceLadder([56, 64, 72, 96, 96]),
        padding: spaceLadder([4, 6, 8, 10, 12]),
        gap: spaceLadder([4, 6, 8, 10, 12]),
    },
    persistentStates: {},
    previewStates: {},
    statePseudo: {},
    parts: [],
    playOnly: [],
    display: {
        root: { fill: 'bg', stroke: 'border', strokeWidth: 'borderWidth', radius: 'radius', paddingX: 'padding', paddingY: 'padding', gap: 'gap' },
        columns: { gap: 'gap' },
        hoursBox: { width: 'columnWidth', height: 'columnHeight' },
        minutesBox: { width: 'columnWidth', height: 'columnHeight' },
        secondsBox: { width: 'columnWidth', height: 'columnHeight' },
        actionsBox: { gap: 'gap' },
    },
    events: [],
};
