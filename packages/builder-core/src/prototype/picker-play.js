// The clear button of a Date Picker or a Time Picker in Play: it empties the picker, the date and the time it holds, the calendar's choice and the time panel's, and the trigger shows
// its placeholder again. Element-like objects only.
import { composeField } from './date-field.js';
import { clearCalendar } from './calendar-play.js';

/**
 * A click on a picker's clear button. A disabled or read only picker keeps its value.
 * @param {any} target the clicked element
 * @returns {boolean} whether it emptied a picker
 */
export function applyClear(target) {
    const button = target.closest?.('[data-press="clear"]');
    const field = button?.closest('[data-date-field]');
    if (!button || !field || field.hasAttribute('aria-disabled') || field.hasAttribute('readonly')) return false;
    field.removeAttribute('data-date-part');
    field.removeAttribute('data-time-part');
    composeField(field);
    for (const calendar of field.querySelectorAll('[data-cal-type]')) clearCalendar(calendar);
    for (const panel of field.querySelectorAll('[data-time-panel]')) for (const option of panel.querySelectorAll('[data-time-option]')) option.removeAttribute('data-selected');
    return true;
}
