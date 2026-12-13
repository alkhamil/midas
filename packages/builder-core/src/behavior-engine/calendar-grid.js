// The cells of a calendar (pure): what each of the day, month and year views holds. Dates are ISO text ('yyyy-mm-dd', months 'yyyy-mm'); weeks start on Monday. The studio
// writes these into the calendar's cells (each cell's label, its ISO value and its states), and Play reads the same data off the cells; nothing here reads a template.

/** The weekday labels, Monday first. */
export const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
/** The month labels. */
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const FULL_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const pad = n => String(n).padStart(2, '0');
/** ISO text of a date given by year, month (1 to 12) and day; JS dates roll over, so a day past the month's end is the next month's. */
export function isoOf(year, month, day) {
    const d = new Date(Date.UTC(year, month - 1, day));
    return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

/** Whether text is a valid ISO date (a real day of a real month). */
export function isIsoDate(text) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(text ?? ''));
    return m !== null && isoOf(Number(m[1]), Number(m[2]), Number(m[3])) === text;
}

/**
 * The three cells' common flags: the date is chosen (the value, or the end of a range), today, out of the allowed range (`min` and `max` are ISO texts, or empty for none), or
 * between the two ends of a range. `maxDays` limits a range: once only its start is chosen, a day further than that many days from it is out.
 */
function flags(iso, { value, end = '', today, min, max, maxDays }) {
    const apart = value && !end && Number.isFinite(maxDays) && Math.abs(Date.parse(iso) - Date.parse(value)) / 86400000 > maxDays;
    return { selected: iso === value || (Boolean(end) && iso === end), today: iso === today, disabled: (Boolean(min) && iso < min) || (Boolean(max) && iso > max) || Boolean(apart), inRange: Boolean(value) && Boolean(end) && iso > value && iso < end };
}

/**
 * The 42 cells of the day view for a month: the weeks from the Monday on or before the 1st, six of them. A day of the previous or next month is `outside`.
 * @param {{ year: number, month: number, value?: string, end?: string, today?: string, min?: string, max?: string, maxDays?: number }} spec month is 1 to 12; `end` is the end of a range
 * @returns {{ label: string, value: string, outside: boolean, selected: boolean, today: boolean, disabled: boolean, inRange: boolean }[]}
 */
export function dayCells(spec) {
    const { year, month } = spec;
    const first = new Date(Date.UTC(year, month - 1, 1));
    const lead = (first.getUTCDay() + 6) % 7;
    return Array.from({ length: 42 }, (_, i) => {
        const iso = isoOf(year, month, 1 - lead + i);
        const m = Number(iso.slice(5, 7));
        return { label: String(Number(iso.slice(8))), value: iso, outside: m !== month, ...flags(iso, spec) };
    });
}

/** The 12 cells of the month view for a year: a month is chosen while the value is in it, and disabled while the whole month is out of range. */
export function monthCells(spec) {
    const { year, value = '', min = '', max = '' } = spec;
    return MONTHS.map((label, i) => {
        const key = `${year}-${pad(i + 1)}`, last = isoOf(year, i + 2, 0), first = `${key}-01`;
        return { label, value: key, outside: false, inRange: false, selected: value.startsWith(key), today: String(spec.today ?? '').startsWith(key), disabled: (Boolean(min) && last < min) || (Boolean(max) && first > max) };
    });
}

/** The first year of the 12-year block a year sits in. */
export const yearBlockOf = year => year - (((year % 12) + 12) % 12);

/** The 12 cells of the year view: the block of years the year sits in. */
export function yearCells(spec) {
    const { year, value = '', min = '', max = '' } = spec, start = yearBlockOf(year);
    return Array.from({ length: 12 }, (_, i) => {
        const y = start + i, key = String(y);
        return { label: key, value: key, outside: false, inRange: false, selected: value.startsWith(key), today: String(spec.today ?? '').startsWith(key), disabled: (Boolean(min) && `${y}-12-31` < min) || (Boolean(max) && `${y}-01-01` > max) };
    });
}

/** The cells of the view the calendar shows: 'date', 'month' or 'year'. */
export function calendarCells(type, spec) {
    return type === 'month' ? monthCells(spec) : type === 'year' ? yearCells(spec) : dayCells(spec);
}

/** The columns and rows each view lays its cells out in. */
export const VIEW_SHAPE = { date: { columns: 7, rows: 6 }, month: { columns: 3, rows: 4 }, year: { columns: 3, rows: 4 } };

/** The title above the cells: the month and year, the year, or the block of years. */
export function calendarTitle(type, year, month) {
    if (type === 'year') { const start = yearBlockOf(year); return `${start} – ${start + 11}`; }
    return type === 'month' ? String(year) : `${FULL_MONTHS[month - 1]} ${year}`;
}

/**
 * The year and month an arrow moves the view to: a month a month at a time in the day view, a year in the month view, a block of 12 in the year view.
 * @param {string} type
 * @param {number} year
 * @param {number} month 1 to 12
 * @param {1 | -1} step
 * @returns {{ year: number, month: number }}
 */
export function calendarStep(type, year, month, step) {
    if (type === 'year') return { year: year + 12 * step, month };
    if (type === 'month') return { year: year + step, month };
    const at = new Date(Date.UTC(year, month - 1 + step, 1));
    return { year: at.getUTCFullYear(), month: at.getUTCMonth() + 1 };
}

/** A date given by an ISO text, moved by whole days or months (a day past the end of the new month is its last day). */
function movedIso(iso, { days = 0, months = 0 }) {
    const [y, m, d] = iso.split('-').map(Number);
    if (months) {
        const at = new Date(Date.UTC(y, m - 1 + months, 1));
        const last = new Date(Date.UTC(at.getUTCFullYear(), at.getUTCMonth() + 1, 0)).getUTCDate();
        return isoOf(at.getUTCFullYear(), at.getUTCMonth() + 1, Math.min(d, last));
    }
    return isoOf(y, m, d + days);
}

/**
 * Where the keyboard focus goes from a cell of the view: arrows move by a cell (a week up and down in the day view, a row in the month and year views), Page Up and Page Down by a
 * month (a year in the month and year views), Home and End to the first and last of the week (the year, in the month view; the block, in the year view). The focus is an ISO text of
 * the view's own kind ('yyyy-mm-dd', 'yyyy-mm' or 'yyyy'); null for a key that does not move it.
 * @param {string} type date, month or year
 * @param {string} active the focused cell's value
 * @param {string} key
 * @returns {string | null}
 */
export function shiftFocus(type, active, key) {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1 }[key];
    const row = key === 'ArrowUp' || key === 'ArrowDown';
    const page = key === 'PageUp' ? -1 : key === 'PageDown' ? 1 : 0;
    if (type === 'date') {
        if (step) return movedIso(active, { days: step * (row ? 7 : 1) });
        if (page) return movedIso(active, { months: page });
        const weekday = (new Date(`${active}T00:00:00Z`).getUTCDay() + 6) % 7;
        if (key === 'Home') return movedIso(active, { days: -weekday });
        if (key === 'End') return movedIso(active, { days: 6 - weekday });
        return null;
    }
    if (type === 'month') {
        const [y, m] = active.split('-').map(Number);
        const at = months => { const d = new Date(Date.UTC(y, m - 1 + months, 1)); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`; };
        if (step) return at(step * (row ? 3 : 1));
        if (page) return at(12 * page);
        if (key === 'Home') return `${y}-01`;
        if (key === 'End') return `${y}-12`;
        return null;
    }
    const y = Number(active);
    if (step) return String(y + step * (row ? 3 : 1));
    if (page) return String(y + 12 * page);
    if (key === 'Home') return String(yearBlockOf(y));
    if (key === 'End') return String(yearBlockOf(y) + 11);
    return null;
}
