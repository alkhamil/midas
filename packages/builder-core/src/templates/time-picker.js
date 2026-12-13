import { pickerSchema } from './picker-base.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Time Picker (Modula WDS time picker): the picker shape of picker-base.js with a clock icon and, in its popup, a Time Panel. In Play a number picked in a column writes `HH:mm:ss`
// into the trigger's text, Now picks the current time and OK closes the popup (time-play.js).

/** @type {TemplateSchema} */
export const TIME_PICKER = pickerSchema({
    id: 'antd-time-picker',
    name: 'Time Picker',
    placeholder: 'Select time',
    iconRole: 'clock',
    iconLabel: 'Clock icon',
    accepts: ['antd-time-panel'],
    seed: 'antd-time-panel',
    contentName: 'Content',
    contentDescription: 'The time panel of the popup',
    max: 1,
});
