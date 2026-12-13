import { pickerSchema } from './picker-base.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Date Picker (Modula WDS date picker; antd DatePicker structure): the picker shape of picker-base.js with a calendar icon and, in its popup, a Calendar (and a Time Panel the designer
// adds beside it). In Play a day picked in the calendar is written into the trigger's text and closes the popup; a range (the Calendar's own Range, with its Max days) is written as
// "start – end" once both ends are chosen (calendar-play.js); a Time Panel in the popup adds the time (time-play.js). Min and Max dates, Range and Show time are the Calendar's and the
// popup content's, not props of the picker.

/** @type {TemplateSchema} */
export const DATE_PICKER = pickerSchema({
    id: 'antd-date-picker',
    name: 'Date Picker',
    placeholder: 'Select date',
    iconRole: 'calendar',
    iconLabel: 'Calendar icon',
    accepts: ['antd-calendar', 'antd-time-panel'],
    seed: 'antd-calendar',
    contentName: 'Content',
    contentDescription: 'The calendar of the popup, and a time panel beside it',
});
