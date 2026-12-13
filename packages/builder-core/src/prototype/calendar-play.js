// A calendar in Play: its arrows move the month (or the year, or the block of years), its title switches the view (date, month, year), and a month or a year picked in
// those views goes back down. The calendar's root says the date it shows (dom-tree.js `data-cal-*`); its rows and cells are marked by their templates (`data-cal-row`,
// `data-cal-cell`). The cells' labels, values and flags are the same ones the studio writes on the canvas (calendar-grid.js). Element-like objects only.
import { composeField, closeField } from './date-field.js';
import { calendarCells, calendarStep, calendarTitle, shiftFocus, VIEW_SHAPE } from '../behavior-engine/calendar-grid.js';

const read = root => ({
    type: root.getAttribute('data-cal-type'), year: Number(root.getAttribute('data-cal-year')), month: Number(root.getAttribute('data-cal-month')),
    value: root.getAttribute('data-cal-value') ?? '', end: root.getAttribute('data-cal-end') ?? '', maxDays: root.hasAttribute('data-cal-max-days') ? Number(root.getAttribute('data-cal-max-days')) : undefined, today: root.getAttribute('data-cal-today') ?? '', min: root.getAttribute('data-cal-min') ?? '', max: root.getAttribute('data-cal-max') ?? '',
});

/** Writes a flag attribute: present while it holds. */
const flag = (el, name, on) => (on ? el.setAttribute(name, '') : el.removeAttribute(name));

/** Draws the view the root's attributes say: the title, the weekday row, and the rows and cells that the view holds, each cell with its label, value and flags. */
function render(root) {
    const state = read(root), shape = VIEW_SHAPE[state.type], cells = calendarCells(state.type, state), focus = root.getAttribute('data-cal-focus') ?? '';
    const title = root.querySelector(`.${root.getAttribute('data-cal-title')}`);
    if (title) title.textContent = calendarTitle(state.type, state.year, state.month);
    const weekdays = root.querySelector(`.${root.getAttribute('data-cal-weekdays')}`);
    if (weekdays) weekdays.style.display = state.type === 'date' ? '' : 'none';
    root.querySelectorAll('[data-cal-row]').forEach((row, r) => {
        row.style.display = r < shape.rows ? '' : 'none';
        row.querySelectorAll('[data-cal-cell]').forEach((el, c) => {
            el.style.display = c < shape.columns ? '' : 'none';
            const cell = cells[r * shape.columns + c];
            if (!cell || c >= shape.columns) return;
            const label = el.querySelector('span,div') ?? el;
            label.textContent = cell.label;
            el.setAttribute('data-value', cell.value);
            flag(el, 'data-selected', cell.selected);
            flag(el, 'data-today', cell.today);
            flag(el, 'data-in-range', cell.inRange);
            flag(el, 'data-focused', Boolean(focus) && cell.value === focus);
            flag(el, 'data-outside', cell.outside);
            flag(el, 'aria-disabled', cell.disabled);
            flag(el, 'disabled', cell.disabled);
        });
    });
}

/**
 * A calendar that sits in a Date Picker hands the date it has settled on to the picker's field and closes the picker: a single date, or a range once both its ends are chosen
 * (written as `start,end`, the way Modula's value is). The field is the picker's root (`data-date-field`); its input shows the text.
 * @param {any} root the calendar's root
 */
function finish(root) {
    const field = root.closest?.('[data-date-field]');
    if (!field) return;
    const start = root.getAttribute('data-cal-value') ?? '', end = root.getAttribute('data-cal-end') ?? '';
    field.setAttribute('data-date-part', root.hasAttribute('data-cal-range') ? `${start} – ${end}` : start);
    composeField(field);
    // With a time panel beside the calendar the popup stays open for the time; else the date closes it.
    if (!field.querySelector('[data-time-panel]')) closeField(field);
}

/** Empties a calendar's choice (the value and the end of a range) and draws it again. */
export function clearCalendar(root) {
    root.setAttribute('data-cal-value', '');
    root.setAttribute('data-cal-end', '');
    root.removeAttribute('data-cal-focus');
    render(root);
}

/**
 * A click in Play on a calendar: an arrow or the title (a press), or a cell of the month or year view. Returns whether the click moved the view.
 * @param {any} target the clicked element
 * @returns {boolean}
 */
export function applyCalendar(target) {
    const root = target.closest?.('[data-cal-type]');
    if (!root) return false;
    const state = read(root);
    const press = target.closest('[data-press="calendar"]');
    if (press && root.contains(press)) {
        const action = press.getAttribute('data-press-calendar');
        // A view of another kind has its own focus: it starts again from the date the keys reach.
        root.removeAttribute('data-cal-focus');
        if (action === 'view') root.setAttribute('data-cal-type', state.type === 'date' ? 'month' : 'year');
        else {
            const next = calendarStep(state.type, state.year, state.month, action === 'next' ? 1 : -1);
            root.setAttribute('data-cal-year', String(next.year));
            root.setAttribute('data-cal-month', String(next.month));
        }
        render(root);
        return true;
    }
    const cell = target.closest('[data-cal-cell]');
    if (!cell || !root.contains(cell) || cell.hasAttribute('aria-disabled')) return false;
    const value = cell.getAttribute('data-value') ?? '';
    root.setAttribute('data-cal-focus', value);
    // A day chosen is the calendar's value (the toggle has selected it), or an end of its range; a month or a year chosen goes back down a view.
    if (state.type === 'date') {
        if (root.hasAttribute('data-cal-range')) {
            // The first click sets the start; the second sets the end (a day before the start begins again); then the range is done.
            const again = !state.value || state.end || value < state.value;
            root.setAttribute('data-cal-value', again ? value : state.value);
            root.setAttribute('data-cal-end', again ? '' : value);
            render(root);
            if (!again) finish(root);
            return true;
        }
        if (!cell.hasAttribute('data-selected')) return false;
        root.setAttribute('data-cal-value', value);
        finish(root);
        return false;
    }
    if (state.type === 'month') { root.setAttribute('data-cal-type', 'date'); root.setAttribute('data-cal-year', value.slice(0, 4)); root.setAttribute('data-cal-month', String(Number(value.slice(5, 7)))); }
    else { root.setAttribute('data-cal-type', 'month'); root.setAttribute('data-cal-year', value); }
    render(root);
    return true;
}

const pad = n => String(n).padStart(2, '0');

/** Where the keys start from: the chosen date, else the first of the month shown (the first month of the year, the year itself). */
function focusStart(state) {
    if (state.type === 'date') return state.value || `${state.year}-${pad(state.month)}-01`;
    if (state.type === 'month') return state.value.startsWith(String(state.year)) ? state.value.slice(0, 7) : `${state.year}-${pad(state.month)}`;
    return String(state.value ? Number(state.value.slice(0, 4)) : state.year);
}

/**
 * A key on a calendar (a press on its root or in it): the arrows, Page Up and Down, Home and End move the focused cell and carry the view to it; Enter and Space choose the focused
 * cell as a click does. Returns whether the key was taken.
 * @param {any} target the focused element
 * @param {string} key
 * @returns {boolean}
 */
export function calendarKey(target, key) {
    const root = target.closest?.('[data-cal-type]');
    if (!root) return false;
    if (key === 'Enter' || key === ' ') {
        const cell = [...root.querySelectorAll('[data-cal-cell]')].find(c => c.hasAttribute('data-focused'));
        if (!cell || cell.hasAttribute('aria-disabled')) return false;
        root.querySelectorAll('[data-cal-cell]').forEach(c => c.removeAttribute('data-selected'));
        cell.setAttribute('data-selected', '');
        applyCalendar(cell);
        return true;
    }
    const state = read(root);
    const next = shiftFocus(state.type, root.getAttribute('data-cal-focus') || focusStart(state), key);
    if (next === null) return false;
    root.setAttribute('data-cal-focus', next);
    if (state.type === 'date') { root.setAttribute('data-cal-year', next.slice(0, 4)); root.setAttribute('data-cal-month', String(Number(next.slice(5, 7)))); }
    else if (state.type === 'month') { root.setAttribute('data-cal-year', next.slice(0, 4)); root.setAttribute('data-cal-month', String(Number(next.slice(5, 7)))); }
    else root.setAttribute('data-cal-year', String(Number(next)));
    render(root);
    return true;
}
