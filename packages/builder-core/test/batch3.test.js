// Rating, Slider, Calendar, Time Picker and Date Picker (Modula batch 3, P1): the stars filled by value, the slider's ratio widths, and what each of the others draws and does.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { generateComponent } from '../src/behavior-engine/codegen.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { templateDependencies } from '../src/behavior-engine/design-system.js';
import { filledByValue } from '../src/behavior-engine/box-status.js';
import { shareOf, ratioShare, ratioPx } from '../src/behavior-engine/ratio.js';
import { modelFor, instanceFor } from './helpers/box-template.js';
import { playRootOf } from './helpers/play-root.js';

const get = id => TEMPLATES.get(id);
const layers = (template, props) => instanceFor(modelFor(template), props).slice(1).map(n => n.behavior?.slot ?? n.behavior?.group ?? n.propBind?.slot ?? n.name);
const exportOf = (template, name) => {
    const model = modelFor(template);
    const out = generateComponent(template, model.binding, model.variables, name, model.frame, id => model.created.filter(n => n.parentId === id));
    assert.deepEqual(out.problems, []);
    return { jsx: out.files[`${name}.tsx`] ?? out.files[`${name}.jsx`], css: out.files[`${name}.css`] };
};

test('every schema of the batch is valid', () => {
    for (const id of ['antd-rating-star', 'antd-rating', 'antd-slider']) assert.deepEqual(validateTemplateSchema(get(id)), [], id);
});

test('the Rating holds `max` stars, the first `value` filled, and depends on the star', () => {
    const [stars] = get('antd-rating').slots;
    assert.equal(stars.count, 'max');
    assert.deepEqual(stars.fillBy, { value: 'value', prop: 'filled', readOnly: 'readOnly' });
    assert.deepEqual(templateDependencies(get('antd-rating'), [...TEMPLATES.values()]), ['antd-rating-star']);
    assert.deepEqual(filledByValue(3, 5), [true, true, true, false, false]);
    assert.deepEqual(filledByValue(0, 3), [false, false, false]);
    assert.deepEqual(filledByValue(9, 2), [true, true]);
    assert.deepEqual(filledByValue(NaN, 2), [false, false]);
    assert.deepEqual(filledByValue(2.9, 4), [true, true, false, false], 'a part of a star does not fill it');
});

test('a star is the warning colour while filled and the disabled colour while empty', () => {
    const star = get('antd-rating-star');
    assert.equal(star.tokenRoles.fg, 'fg-disabled');
    assert.equal(star.tokenRoles['fg-filled'], 'preset-warning-solid');
    assert.equal(star.persistentStates.filled.tokens.fg, 'fg-filled');
    assert.equal(star.icons[0].role, 'star');
});

test('the share a layer covers is its stretch of the scale, clamped, and the width is that share of the rail less the thumbs', () => {
    assert.equal(shareOf(40, 0, 100), 0.4);
    assert.equal(shareOf(150, 0, 100), 1);
    assert.equal(shareOf(-5, 0, 100), 0);
    assert.equal(shareOf(5, 10, 10), 0, 'an empty span covers nothing');
    assert.equal(shareOf('x', 0, 100), 0);
    assert.equal(ratioShare({ from: 20, to: 60, min: 0, max: 100 }), 0.4);
    assert.equal(ratioShare({ from: 60, to: 20, min: 0, max: 100 }), 0, 'a backwards stretch is nothing');
    assert.equal(ratioPx({ from: 0, to: 50, min: 0, max: 100, total: 240, reserve: 20 }), 110);
    assert.equal(ratioPx({ from: 20, to: 60, min: 0, max: 100, total: 240, reserve: 40 }), 80);
});

test('the Slider has the lead and the first thumb only in range, and writes its widths from the value', () => {
    const slider = get('antd-slider');
    const single = layers(slider, { range: false });
    assert.ok(single.includes('fill') && single.includes('thumb') && !single.includes('lead') && !single.includes('thumbStart'));
    const range = layers(slider, { range: true });
    assert.ok(range.includes('lead') && range.includes('thumbStart'));
    assert.deepEqual(slider.ratio.layers, [{ layer: 'lead', to: 'start' }, { layer: 'fill', to: 'value', from: 'start', fromIf: 'range' }]);
    assert.equal(slider.rootWidth, 240);
});

test('the Slider export takes the share of the rail less one thumb, or two in range, and writes the share from the props', () => {
    const { jsx, css } = exportOf(get('antd-slider'), 'Slider');
    assert.match(jsx, /'--antd-slider-ratio-fill': String\(ratioShare\(range \? start : min, value, min, max\)\)/);
    assert.match(jsx, /data-range=\{range \|\| undefined\}/);
    assert.match(jsx, /function ratioShare\(from, to, min, max\)/);
    assert.match(css, /\.antd-slider \.antd-slider-fill \{ width: calc\(\(100% - var\(--antd-slider-thumb-size\)\) \* var\(--antd-slider-ratio-fill\)\); \}/);
    assert.match(css, /\.antd-slider\[data-range\] \.antd-slider-fill \{ width: calc\(\(100% - var\(--antd-slider-thumb-size\) \* 2\) \* var\(--antd-slider-ratio-fill\)\); \}/);
});

// ---- Calendar ----

import { dayCells, monthCells, yearCells, calendarCells, calendarTitle, calendarStep, isIsoDate, isoOf, yearBlockOf, VIEW_SHAPE } from '../src/behavior-engine/calendar-grid.js';
import { resolveProps } from '../src/behavior-engine/instance-props.js';

test('the day view is six Monday-first weeks: the days of the neighbouring months are outside, and the chosen day, today and the limits are flagged', () => {
    const cells = dayCells({ year: 2026, month: 12, value: '2026-12-13', today: '2026-12-14', min: '2026-12-05', max: '2026-12-20' });
    assert.equal(cells.length, 42);
    assert.deepEqual(cells.slice(0, 3).map(c => [c.label, c.value, c.outside]), [['30', '2026-11-30', true], ['1', '2026-12-01', false], ['2', '2026-12-02', false]]);
    assert.equal(cells[41].value, '2027-01-10');
    assert.deepEqual(cells.filter(c => c.selected).map(c => c.value), ['2026-12-13']);
    assert.deepEqual(cells.filter(c => c.today).map(c => c.value), ['2026-12-14']);
    assert.equal(cells.find(c => c.value === '2026-12-04').disabled, true, 'before the minimum');
    assert.equal(cells.find(c => c.value === '2026-12-05').disabled, false);
    assert.equal(cells.find(c => c.value === '2026-12-21').disabled, true, 'after the maximum');
});

test('a month that starts on Monday has no days of the month before, and leap days are real', () => {
    assert.equal(dayCells({ year: 2025, month: 12 })[0].value, '2025-12-01');
    assert.ok(dayCells({ year: 2028, month: 2 }).some(c => c.value === '2028-02-29' && !c.outside));
    assert.ok(!dayCells({ year: 2026, month: 2 }).some(c => c.value === '2026-02-29'));
});

test('the month and year views hold twelve cells: a month is chosen while the value is in it, and a year block starts on a multiple of twelve', () => {
    const months = monthCells({ year: 2026, value: '2026-12-13', min: '2026-03-10', max: '2026-11-20' });
    assert.deepEqual(months.map(c => c.label).slice(0, 3), ['Jan', 'Feb', 'Mar']);
    assert.deepEqual(months.filter(c => c.selected).map(c => c.value), ['2026-12']);
    assert.deepEqual(months.filter(c => c.disabled).map(c => c.label), ['Jan', 'Feb', 'Dec']);
    assert.equal(yearBlockOf(2026), 2016);
    const years = yearCells({ year: 2026, value: '2026-12-13' });
    assert.deepEqual([years[0].label, years[11].label], ['2016', '2027']);
    assert.deepEqual(years.filter(c => c.selected).map(c => c.label), ['2026']);
    assert.equal(calendarCells('month', { year: 2026 }).length, 12);
    assert.equal(calendarCells('year', { year: 2026 }).length, 12);
    assert.equal(calendarCells('date', { year: 2026, month: 1 }).length, 42);
    assert.deepEqual(VIEW_SHAPE, { date: { columns: 7, rows: 6 }, month: { columns: 3, rows: 4 }, year: { columns: 3, rows: 4 } });
});

test('the title and the arrows follow the view', () => {
    assert.equal(calendarTitle('date', 2026, 12), 'December 2026');
    assert.equal(calendarTitle('month', 2026, 12), '2026');
    assert.equal(calendarTitle('year', 2026, 12), '2016 – 2027');
    assert.deepEqual(calendarStep('date', 2026, 12, 1), { year: 2027, month: 1 });
    assert.deepEqual(calendarStep('date', 2026, 1, -1), { year: 2025, month: 12 });
    assert.deepEqual(calendarStep('month', 2026, 6, 1), { year: 2027, month: 6 });
    assert.deepEqual(calendarStep('year', 2026, 6, -1), { year: 2014, month: 6 });
});

test('ISO dates are checked as real days', () => {
    assert.ok(isIsoDate('2026-12-13') && isIsoDate('2028-02-29'));
    assert.ok(!isIsoDate('2026-02-29') && !isIsoDate('2026-13-01') && !isIsoDate('26-1-1') && !isIsoDate(''));
    assert.equal(isoOf(2026, 12, 32), '2027-01-01');
});

test('the Calendar reads its rows and columns from the view: six rows of seven, or four of three, and passes the columns to its rows', () => {
    const cal = get('antd-calendar');
    for (const id of ['antd-day-cell', 'antd-calendar-row', 'antd-calendar']) assert.deepEqual(validateTemplateSchema(get(id)), [], id);
    const read = type => { const v = resolveProps(cal, { type }); return [v.weeks, v.columns]; };
    assert.deepEqual(read('date'), [6, 7]);
    assert.deepEqual(read('month'), [4, 3]);
    assert.deepEqual(read('year'), [4, 3]);
    assert.deepEqual(cal.slots[0].propagate, { columns: 'columns' });
    assert.equal(cal.slots[0].count, 'weeks');
    assert.equal(get('antd-calendar-row').slots[0].count, 'columns');
    assert.deepEqual(templateDependencies(cal, [...TEMPLATES.values()]).sort(), ['antd-calendar-row']);
    assert.deepEqual(templateDependencies(get('antd-calendar-row'), [...TEMPLATES.values()]), ['antd-day-cell']);
});

test('the weekday labels are there in the day view only', () => {
    const cal = get('antd-calendar');
    assert.ok(layers(cal, { type: 'date' }).includes('weekdays'));
    assert.ok(!layers(cal, { type: 'month' }).includes('weekdays'));
});

test('a Day Cell is exclusive in its grid, and its states mute, ring or fill it', () => {
    const cell = get('antd-day-cell');
    assert.deepEqual(cell.toggle, { prop: 'selected', once: true, exclusive: true });
    assert.deepEqual(Object.keys(cell.persistentStates), ['today', 'focused', 'inRange', 'outside', 'selected', 'disabled']);
    assert.equal(cell.persistentStates.today.tokens.border, 'border-today');
    assert.equal(cell.persistentStates.selected.tokens.bg, 'bg-selected');
});

// ---- Calendar in Play ----

import { applyCalendar } from '../src/prototype/calendar-play.js';

/** A small element tree with the selectors calendar-play.js uses: `.class`, `[attr]`, `[attr="value"]` and `a,b` (a tag list). */
function fakeEl(tag, attrs = {}, parent = null, cls = '') {
    const el = {
        tag, cls, a: { ...attrs }, parentElement: parent, kids: [], style: {}, textContent: '',
        hasAttribute: n => n in el.a, getAttribute: n => (n in el.a ? el.a[n] : null), setAttribute: (n, v) => { el.a[n] = v; }, removeAttribute: n => { delete el.a[n]; },
        matches(sel) {
            if (sel.includes(',')) return sel.split(',').some(s => el.matches(s.trim()));
            if (sel.startsWith('.')) return el.cls === sel.slice(1);
            const m = /^\[([^=\]]+)(?:="([^"]*)")?\]$/.exec(sel);
            return m ? (m[2] === undefined ? m[1] in el.a : el.a[m[1]] === m[2]) : el.tag === sel;
        },
        closest(sel) { for (let c = el; c; c = c.parentElement) if (c.matches(sel)) return c; return null; },
        contains(t) { for (let c = t; c; c = c.parentElement) if (c === el) return true; return false; },
        querySelectorAll(sel) { const out = []; const walk = n => n.kids.forEach(k => { if (k.matches(sel)) out.push(k); walk(k); }); walk(el); return out; },
        querySelector(sel) { return el.querySelectorAll(sel)[0] ?? null; },
    };
    Object.defineProperty(el, 'children', { get: () => el.kids });
    parent?.kids.push(el);
    return el;
}

/** A Calendar as Play draws it: the root, a header (title, two arrows), the weekday row and six rows of seven cells. */
function playCalendar(extra = {}) {
    const root = fakeEl('div', { 'data-cal-type': 'date', 'data-cal-year': '2026', 'data-cal-month': '12', 'data-cal-value': '2026-12-13', 'data-cal-today': '', 'data-cal-min': '', 'data-cal-max': '', 'data-cal-title': 'cal-title', 'data-cal-weekdays': 'cal-weekdays', ...extra });
    const prev = fakeEl('div', { 'data-press': 'calendar', 'data-press-calendar': 'prev' }, root);
    const view = fakeEl('div', { 'data-press': 'calendar', 'data-press-calendar': 'view' }, root);
    const title = fakeEl('span', {}, view, 'cal-title');
    const next = fakeEl('div', { 'data-press': 'calendar', 'data-press-calendar': 'next' }, root);
    const weekdays = fakeEl('div', {}, root, 'cal-weekdays');
    const rows = Array.from({ length: 6 }, () => { const row = fakeEl('div', { 'data-cal-row': '' }, root); return { row, cells: Array.from({ length: 7 }, () => { const cell = fakeEl('div', { 'data-cal-cell': '' }, row); fakeEl('span', {}, cell); return cell; }) }; });
    return { root, prev, next, view, title, weekdays, rows };
}

test('the arrows move the month and re-label the grid; the title switches the view and hides the weekdays and the spare rows and columns', () => {
    const c = playCalendar();
    assert.equal(applyCalendar(c.next), true);
    assert.equal(c.root.getAttribute('data-cal-year'), '2027');
    assert.equal(c.root.getAttribute('data-cal-month'), '1');
    assert.equal(c.title.textContent, 'January 2027');
    assert.equal(c.rows[0].cells[0].getAttribute('data-value'), '2026-12-28');
    assert.equal(c.rows[0].cells[0].kids[0].textContent, '28');
    assert.ok(c.rows[0].cells[0].hasAttribute('data-outside'));
    applyCalendar(c.prev);
    assert.equal(c.title.textContent, 'December 2026');
    applyCalendar(c.view);
    assert.equal(c.root.getAttribute('data-cal-type'), 'month');
    assert.equal(c.title.textContent, '2026');
    assert.equal(c.weekdays.style.display, 'none');
    assert.equal(c.rows[3].row.style.display, '');
    assert.equal(c.rows[4].row.style.display, 'none');
    assert.equal(c.rows[0].cells[2].style.display, '');
    assert.equal(c.rows[0].cells[3].style.display, 'none');
    assert.equal(c.rows[0].cells[0].kids[0].textContent, 'Jan');
    assert.ok(c.rows[3].cells[2].hasAttribute('data-selected'), 'December holds the chosen day');
});

test('a month picked in the month view goes back to its days, a year picked in the year view to its months', () => {
    const c = playCalendar();
    applyCalendar(c.view);
    applyCalendar(c.view);
    assert.equal(c.root.getAttribute('data-cal-type'), 'year');
    assert.equal(c.title.textContent, '2016 – 2027');
    const march = c.rows[0].cells[2];
    assert.equal(march.getAttribute('data-value'), '2018');
    assert.equal(applyCalendar(march.kids[0]), true);
    assert.equal(c.root.getAttribute('data-cal-type'), 'month');
    assert.equal(c.root.getAttribute('data-cal-year'), '2018');
    const mar = c.rows[0].cells[2];
    assert.equal(mar.getAttribute('data-value'), '2018-03');
    applyCalendar(mar.kids[0]);
    assert.equal(c.root.getAttribute('data-cal-type'), 'date');
    assert.equal(c.root.getAttribute('data-cal-month'), '3');
    assert.equal(c.title.textContent, 'March 2018');
});

test('a day chosen becomes the calendar value, and a disabled cell or a click outside a calendar does nothing', () => {
    const c = playCalendar();
    const cell = c.rows[2].cells[3];
    cell.setAttribute('data-value', '2026-12-17');
    cell.setAttribute('data-selected', '');
    assert.equal(applyCalendar(cell.kids[0]), false);
    assert.equal(c.root.getAttribute('data-cal-value'), '2026-12-17');
    applyCalendar(c.view);
    cell.setAttribute('aria-disabled', 'true');
    assert.equal(applyCalendar(cell), false);
    assert.equal(applyCalendar(fakeEl('div')), false);
});

test('the Calendar press says its arrows and its title, and the export reports them to the host', () => {
    const cal = get('antd-calendar');
    assert.deepEqual(cal.press, [{ slot: 'prevBox', calendar: 'prev' }, { slot: 'nextBox', calendar: 'next' }, { slot: 'titleBox', calendar: 'view' }]);
    const { jsx } = exportOf(cal, 'Calendar');
    assert.doesNotMatch(jsx, /onStep|data-press/);
    assert.match(jsx, /onCalendar\?: \(action: 'prev' \| 'next' \| 'view'\) => void;/);
    for (const action of ['prev', 'next', 'view']) assert.match(jsx, new RegExp(`onClick=\\{\\(\\) => \\{ onCalendar\\?\\.\\("${action}"\\); \\}\\}`));
});

// ---- ranges, and a calendar in a Date Picker ----

test('a range marks both ends and the days between, and a start alone limits the days that can end it', () => {
    const cells = dayCells({ year: 2026, month: 12, value: '2026-12-10', end: '2026-12-14' });
    assert.deepEqual(cells.filter(c => c.selected).map(c => c.value), ['2026-12-10', '2026-12-14']);
    assert.deepEqual(cells.filter(c => c.inRange).map(c => c.value), ['2026-12-11', '2026-12-12', '2026-12-13']);
    const open = dayCells({ year: 2026, month: 12, value: '2026-12-10', maxDays: 3 });
    assert.deepEqual(open.filter(c => c.selected).map(c => c.value), ['2026-12-10']);
    assert.equal(open.find(c => c.value === '2026-12-13').disabled, false);
    assert.equal(open.find(c => c.value === '2026-12-14').disabled, true);
    assert.equal(open.find(c => c.value === '2026-12-06').disabled, true, 'a day before the start counts as far');
    assert.ok(open.every(c => !c.inRange));
});

test('in Play a range takes its start, then its end, and a third click starts again; its days between are in range, and the max days limit the end', () => {
    const c = playCalendar({ 'data-cal-range': '', 'data-cal-value': '', 'data-cal-max-days': '5' });
    applyCalendar(c.next);
    applyCalendar(c.prev);
    const cell = iso => c.rows.flatMap(r => r.cells).find(x => x.getAttribute('data-value') === iso);
    assert.equal(applyCalendar(cell('2026-12-10')), true);
    assert.equal(c.root.getAttribute('data-cal-value'), '2026-12-10');
    assert.ok(cell('2026-12-17').hasAttribute('aria-disabled'), 'more than five days from the start');
    assert.ok(!cell('2026-12-14').hasAttribute('aria-disabled'));
    applyCalendar(cell('2026-12-13'));
    assert.equal(c.root.getAttribute('data-cal-end'), '2026-12-13');
    assert.ok(cell('2026-12-11').hasAttribute('data-in-range') && cell('2026-12-12').hasAttribute('data-in-range'));
    assert.ok(cell('2026-12-10').hasAttribute('data-selected') && cell('2026-12-13').hasAttribute('data-selected'));
    applyCalendar(cell('2026-12-02'));
    assert.deepEqual([c.root.getAttribute('data-cal-value'), c.root.getAttribute('data-cal-end')], ['2026-12-02', ''], 'a third click starts again');
    assert.ok(!cell('2026-12-11').hasAttribute('data-in-range'));
});

test('a calendar in a Date Picker writes its date into the picker\'s text and closes the popup', () => {
    const field = fakeEl('div', { 'data-date-field': '', 'data-press-root': '', 'data-open': '', 'data-date-text': 'field-text' });
    const text = fakeEl('span', {}, field, 'field-text');
    fakeEl('div', { 'data-popup': 'data-open' }, field);
    const c = playCalendar();
    c.root.parentElement = field;
    field.kids.push(c.root);
    const cell = c.rows[2].cells[3];
    cell.setAttribute('data-value', '2026-12-17');
    cell.setAttribute('data-selected', '');
    applyCalendar(cell.kids[0]);
    assert.equal(text.textContent, '2026-12-17');
    assert.ok(!field.hasAttribute('data-open'), 'the popup is closed');
    const range = playCalendar({ 'data-cal-range': '', 'data-cal-value': '2026-12-10' });
    range.root.parentElement = field;
    field.kids.push(range.root);
    field.setAttribute('data-open', '');
    const end = range.rows[1].cells[0];
    end.setAttribute('data-value', '2026-12-13');
    applyCalendar(end.kids[0]);
    assert.equal(text.textContent, '2026-12-10 – 2026-12-13');
    assert.ok(!field.hasAttribute('data-open'));
});

// ---- Time Panel and the pickers ----

import { applyTime } from '../src/prototype/time-play.js';
import { numberedLabel } from '../src/behavior-engine/box-count.js';

/** A time panel in a picker, as Play draws it: three columns of options 00..n and an actions box holding Now and OK. */
function playTime() {
    const field = fakeEl('div', { 'data-date-field': '', 'data-open': '', 'data-date-text': 'field-text' });
    const text = fakeEl('span', {}, field, 'field-text');
    fakeEl('div', { 'data-popup': 'data-open' }, field);
    const panel = fakeEl('div', { 'data-time-panel': '', 'data-time-cols': 'h,m,s', 'data-time-actions': 'acts' }, field);
    const cols = [['h', 24], ['m', 60], ['s', 60]].map(([cls, n]) => { const col = fakeEl('div', {}, panel, cls); const opts = Array.from({ length: n }, (_, i) => fakeEl('div', { 'data-time-option': '', 'data-value': numberedLabel(i) }, col)); return { col, opts }; });
    const acts = fakeEl('div', {}, panel, 'acts');
    const now = fakeEl('div', {}, acts), ok = fakeEl('div', {}, acts);
    return { field, text, panel, cols, now, ok };
}
const pick = (t, c, i) => { t.cols[c].opts.forEach(o => o.removeAttribute('data-selected')); t.cols[c].opts[i].setAttribute('data-selected', ''); applyTime(t.cols[c].opts[i]); };

test('numbered boxes label their items by place with a zero pad', () => {
    assert.equal(numberedLabel(0), '00');
    assert.equal(numberedLabel(7), '07');
    assert.equal(numberedLabel(59), '59');
    assert.equal(numberedLabel(7, 3), '007');
});

test('a time picked in the three columns is written as HH:mm:ss once every column has one, and OK closes the popup', () => {
    const t = playTime();
    pick(t, 0, 9);
    assert.equal(t.text.textContent, '', 'a column still has none');
    pick(t, 1, 5);
    pick(t, 2, 30);
    assert.equal(t.text.textContent, '09:05:30');
    assert.ok(t.field.hasAttribute('data-open'));
    assert.equal(applyTime(t.ok), true);
    assert.ok(!t.field.hasAttribute('data-open'));
    assert.equal(applyTime(fakeEl('div')), false);
});

test('Now picks the current time in every column and writes it, and a date and a time are joined in the field', () => {
    const t = playTime();
    applyTime(t.now);
    const selected = t.cols.map(c => c.opts.findIndex(o => o.hasAttribute('data-selected')));
    assert.ok(selected.every(i => i >= 0), 'one option selected in each column');
    assert.equal(t.text.textContent, selected.map(i => numberedLabel(i)).join(':'));
    assert.ok(t.field.hasAttribute('data-open'), 'Now leaves the popup open');
    t.field.setAttribute('data-date-part', '2026-12-17');
    pick(t, 0, 1);
    assert.equal(t.text.textContent, `2026-12-17 ${numberedLabel(1)}:${numberedLabel(selected[1])}:${numberedLabel(selected[2])}`);
});

test('the pickers are a trigger and a popup of a calendar and a time panel, and the time panel numbers its three columns', () => {
    const date = get('antd-date-picker'), time = get('antd-time-picker'), panel = get('antd-time-panel');
    for (const id of ['antd-time-option', 'antd-time-panel', 'antd-date-picker', 'antd-time-picker']) assert.deepEqual(validateTemplateSchema(get(id)), [], id);
    assert.deepEqual(date.press, [{ slot: 'trigger', toggleState: 'open' }, { slot: 'clearBox', clear: true }]);
    assert.deepEqual(date.popups, [{ slot: 'popupContent', state: 'open' }]);
    assert.deepEqual(date.slots[0].accepts, ['antd-calendar', 'antd-time-panel']);
    assert.deepEqual(time.slots[0].accepts, ['antd-time-panel']);
    assert.equal(date.icons[0].role, 'calendar');
    assert.equal(time.icons[0].role, 'clock');
    assert.deepEqual(panel.slots.slice(0, 3).map(x => [x.count, x.numbered.pad]), [['hours', 2], ['minutes', 2], ['seconds', 2]]);
    assert.deepEqual([panel.props.hours.default, panel.props.minutes.default, panel.props.seconds.default], [24, 60, 60]);
    assert.deepEqual(templateDependencies(date, [...TEMPLATES.values()]).sort(), ['antd-calendar', 'antd-time-panel']);
    assert.deepEqual(templateDependencies(panel, [...TEMPLATES.values()]).sort(), ['antd-time-option', 'button']);
    assert.equal(panel.anatomy.find(x => x.id === 'hoursBox').clip, true);
});

test('a Date Picker draws its trigger text and the popup for the Play marks', () => {
    const root = playRootOf(get('antd-date-picker'), {}).root.attrs;
    assert.equal(root['data-date-text'], 'antd-date-picker-triggerText');
    const panel = playRootOf(get('antd-time-panel'), {}).root.attrs;
    assert.equal(panel['data-time-cols'], 'antd-time-panel-hoursBox,antd-time-panel-minutesBox,antd-time-panel-secondsBox');
    assert.equal(panel['data-time-actions'], 'antd-time-panel-actionsBox');
    const cell = playRootOf(get('antd-day-cell'), { value: '2026-12-17' }).root.attrs;
    assert.equal(cell['data-value'], '2026-12-17');
});

// ---- the parts that were open: rating clicks, slider drag and keys ----

import { applyFill } from '../src/prototype/fill-play.js';
import { sliderSnap, sliderValueAt, startSliderDrag, sliderKey } from '../src/prototype/slider-play.js';

test('a click on a star fills the stars up to it, and a click on the last filled star clears them', () => {
    const box = fakeEl('div', { 'data-fill-by': 'data-filled' });
    const stars = Array.from({ length: 5 }, (_, i) => fakeEl('span', i < 3 ? { 'data-filled': '' } : {}, box));
    const filled = () => stars.map(s => (s.hasAttribute('data-filled') ? 'F' : 'e')).join('');
    assert.equal(applyFill(stars[4]), true);
    assert.equal(filled(), 'FFFFF');
    applyFill(stars[1]);
    assert.equal(filled(), 'FFeee');
    applyFill(stars[1]);
    assert.equal(filled(), 'eeeee', 'the last filled star clears');
    assert.equal(applyFill(fakeEl('div')), false);
});

test('the Rating is read only when its prop says so: the stars carry no fill attribute then', () => {
    const on = playRootOf(get('antd-rating'), {}).root;
    const box = n => (n.children ?? []).find(c => c.attrs?.['data-fill-by'] !== undefined || (c.children ?? []).some(x => x.attrs?.['data-fill-by'] !== undefined));
    const has = tree => JSON.stringify(tree).includes('data-fill-by');
    assert.ok(has(on), 'a rating takes a click');
    assert.ok(!has(playRootOf(get('antd-rating'), { readOnly: true }).root), 'a read only rating does not');
    assert.ok(box);
});

test('a slider value snaps to whole steps from the minimum, stays on the scale, and a drag reads the pointer along the room the thumbs leave', () => {
    const scale = { min: 0, max: 100, step: 5 };
    assert.equal(sliderSnap(0.42, scale), 40);
    assert.equal(sliderSnap(0.43, scale), 45);
    assert.equal(sliderSnap(2, scale), 100);
    assert.equal(sliderSnap(-1, scale), 0);
    assert.equal(sliderSnap(0.5, { min: 10, max: 20, step: 4 }), 14, 'steps count from the minimum');
    assert.equal(sliderSnap(1, { min: 10, max: 19, step: 4 }), 18, 'the last whole step when the step does not divide the span');
    // A 240 wide rail with a 20 thumb: the room is 220 and the first centre is 10 in.
    assert.equal(sliderValueAt({ x: 10, left: 0, width: 240, thumb: 20, range: false, second: false, min: 0, max: 100, step: 1 }), 0);
    assert.equal(sliderValueAt({ x: 120, left: 0, width: 240, thumb: 20, range: false, second: false, min: 0, max: 100, step: 1 }), 50);
    assert.equal(sliderValueAt({ x: 230, left: 0, width: 240, thumb: 20, range: false, second: false, min: 0, max: 100, step: 1 }), 100);
    assert.equal(sliderValueAt({ x: 30, left: 0, width: 240, thumb: 20, range: true, second: true, min: 0, max: 100, step: 1 }), 0, 'the second thumb of a range starts a thumb further');
});

/** A slider as Play draws it: the root with its attributes and four layers, measured by the rects given. */
function playSlider(attrs = {}) {
    const root = fakeEl('div', { 'data-slider': '', 'data-slider-min': '0', 'data-slider-max': '100', 'data-slider-step': '1', 'data-slider-value': '40', 'data-slider-start': '20', 'data-slider-parts': 'lead,first,fill,thumb', ...attrs });
    root.getBoundingClientRect = () => ({ left: 0, width: 240 });
    const mk = cls => { const el = fakeEl('div', {}, root, cls); el.getBoundingClientRect = () => ({ left: 0, width: 20 }); return el; };
    return { root, lead: mk('lead'), first: mk('first'), fill: mk('fill'), thumb: mk('thumb') };
}

test('a drag on a slider sets the value and the fill width, and a disabled slider does not drag', () => {
    const s = playSlider();
    const drag = startSliderDrag(s.thumb, 120);
    assert.equal(s.root.getAttribute('data-slider-value'), '50');
    assert.equal(s.fill.style.width, '110px');
    drag.move(230);
    assert.equal(s.root.getAttribute('data-slider-value'), '100');
    assert.equal(s.fill.style.width, '220px');
    assert.equal(s.root.getAttribute('aria-valuenow'), '100');
    assert.equal(startSliderDrag(playSlider({ 'aria-disabled': 'true' }).thumb, 100), null);
    assert.equal(startSliderDrag(fakeEl('div'), 100), null);
});

test('a range drag moves the nearer thumb and never lets the first pass the second', () => {
    const s = playSlider({ 'data-slider-range': '', 'data-slider-start': '20', 'data-slider-value': '60' });
    s.first.getBoundingClientRect = () => ({ left: 40, width: 20 });
    s.thumb.getBoundingClientRect = () => ({ left: 140, width: 20 });
    const drag = startSliderDrag(s.root, 60);
    assert.equal(s.root.getAttribute('data-slider-value'), '60', 'the first thumb is the nearer one');
    assert.notEqual(s.root.getAttribute('data-slider-start'), '20');
    drag.move(230);
    assert.equal(s.root.getAttribute('data-slider-start'), '60', 'the first thumb stops at the second');
});

test('the keys step a slider, and Shift moves the first thumb of a range', () => {
    const s = playSlider({ 'data-slider-step': '5' });
    assert.equal(sliderKey(s.root, 'ArrowRight'), true);
    assert.equal(s.root.getAttribute('data-slider-value'), '45');
    sliderKey(s.root, 'PageUp');
    assert.equal(s.root.getAttribute('data-slider-value'), '95');
    sliderKey(s.root, 'ArrowUp');
    sliderKey(s.root, 'ArrowUp');
    assert.equal(s.root.getAttribute('data-slider-value'), '100');
    sliderKey(s.root, 'Home');
    assert.equal(s.root.getAttribute('data-slider-value'), '0');
    sliderKey(s.root, 'End');
    assert.equal(s.root.getAttribute('data-slider-value'), '100');
    assert.equal(sliderKey(s.root, 'a'), false);
    assert.equal(sliderKey(fakeEl('div'), 'ArrowRight'), false);
    const r = playSlider({ 'data-slider-range': '', 'data-slider-step': '5' });
    sliderKey(r.root, 'ArrowRight', true);
    assert.equal(r.root.getAttribute('data-slider-start'), '25');
    assert.equal(r.root.getAttribute('data-slider-value'), '40');
});

test('the Slider root says its scale to Play, with a step prop, and is focusable', () => {
    const attrs = playRootOf(get('antd-slider'), { step: 5, value: 45 }).root.attrs;
    assert.equal(attrs['data-slider-step'], '5');
    assert.equal(attrs['data-slider-value'], '45');
    assert.equal(attrs['data-slider-parts'], 'antd-slider-lead,antd-slider-thumbStart,antd-slider-fill,antd-slider-thumb');
    assert.equal(attrs.tabindex, '0');
    assert.ok(!('data-slider-range' in attrs));
});

// ---- the calendar keyboard ----

import { shiftFocus } from '../src/behavior-engine/calendar-grid.js';
import { calendarKey } from '../src/prototype/calendar-play.js';

test('the focus moves by a cell, a week or a month in the day view, and by a row or a year in the month and year views', () => {
    assert.equal(shiftFocus('date', '2026-12-13', 'ArrowRight'), '2026-12-14');
    assert.equal(shiftFocus('date', '2026-12-31', 'ArrowRight'), '2027-01-01');
    assert.equal(shiftFocus('date', '2026-12-13', 'ArrowUp'), '2026-12-06');
    assert.equal(shiftFocus('date', '2026-12-13', 'ArrowDown'), '2026-12-20');
    assert.equal(shiftFocus('date', '2026-12-31', 'PageDown'), '2027-01-31');
    assert.equal(shiftFocus('date', '2026-01-31', 'PageDown'), '2026-02-28', 'a day past the end of the month is its last day');
    assert.equal(shiftFocus('date', '2026-12-13', 'Home'), '2026-12-07');
    assert.equal(shiftFocus('date', '2026-12-13', 'End'), '2026-12-13');
    assert.equal(shiftFocus('month', '2026-12', 'ArrowRight'), '2027-01');
    assert.equal(shiftFocus('month', '2026-02', 'ArrowUp'), '2025-11');
    assert.equal(shiftFocus('month', '2026-02', 'PageUp'), '2025-02');
    assert.equal(shiftFocus('month', '2026-05', 'End'), '2026-12');
    assert.equal(shiftFocus('year', '2026', 'ArrowDown'), '2029');
    assert.equal(shiftFocus('year', '2026', 'Home'), '2016');
    assert.equal(shiftFocus('year', '2026', 'End'), '2027');
    assert.equal(shiftFocus('date', '2026-12-13', 'a'), null);
});

test('the keys move the focused cell, carry the view with it, and Enter chooses it', () => {
    const c = playCalendar();
    applyCalendar(c.next);
    applyCalendar(c.prev);
    const cell = iso => c.rows.flatMap(r => r.cells).find(x => x.getAttribute('data-value') === iso);
    assert.equal(calendarKey(c.root, 'ArrowRight'), true);
    assert.equal(c.root.getAttribute('data-cal-focus'), '2026-12-14', 'from the chosen day');
    assert.ok(cell('2026-12-14').hasAttribute('data-focused'));
    calendarKey(c.root, 'ArrowDown');
    assert.ok(cell('2026-12-21').hasAttribute('data-focused') && !cell('2026-12-14').hasAttribute('data-focused'));
    for (let i = 0; i < 11; i++) calendarKey(c.root, 'ArrowRight');
    assert.equal(c.root.getAttribute('data-cal-focus'), '2027-01-01');
    assert.equal(c.root.getAttribute('data-cal-month'), '1', 'the view followed the focus');
    assert.equal(c.title.textContent, 'January 2027');
    assert.equal(calendarKey(c.root, 'Enter'), true);
    assert.equal(c.root.getAttribute('data-cal-value'), '2027-01-01');
    assert.ok(cell('2027-01-01').hasAttribute('data-selected'));
    assert.equal(calendarKey(c.root, 'q'), false);
    assert.equal(calendarKey(fakeEl('div'), 'ArrowRight'), false);
});

test('a calendar root can take the keys', () => {
    assert.equal(playRootOf(get('antd-calendar'), {}).root.attrs.tabindex, '0');
});

// ---- scrolling a time column ----

import { scrollTimePanel } from '../src/prototype/time-play.js';

test('a time panel scrolls each column to its choice, and the columns scroll in Play and the export', () => {
    const t = playTime();
    t.cols.forEach(({ col, opts }, i) => {
        col.clientHeight = 200;
        opts.forEach((o, k) => { o.offsetTop = k * 32; o.offsetHeight = 32; });
        opts[[9, 5, 0][i]].setAttribute('data-selected', '');
    });
    scrollTimePanel(t.panel);
    assert.equal(t.cols[0].col.scrollTop, 9 * 32 - 84, 'in the middle of the room');
    assert.equal(t.cols[1].col.scrollTop, 76);
    assert.equal(t.cols[2].col.scrollTop, 0, 'never above the top');
    const { css } = exportOf(get('antd-time-panel'), 'TimePanel');
    assert.match(css, /\.antd-time-panel-hoursBox \{ overflow-y: auto; \}/);
    assert.match(css, /\.antd-time-panel-secondsBox \{ overflow-y: auto; \}/);
});

// ---- the pickers' clear button and underline look ----

import { applyClear } from '../src/prototype/picker-play.js';

test('the clear button empties the date, the time and the calendar choice, and the placeholder shows again', () => {
    const t = playTime();
    t.field.setAttribute('data-date-text', 'field-text');
    t.text.textContent = 'Select date';
    pick(t, 0, 9); pick(t, 1, 5); pick(t, 2, 30);
    assert.equal(t.text.textContent, '09:05:30');
    const cal = playCalendar({ 'data-cal-value': '2026-12-17', 'data-cal-end': '2026-12-20' });
    cal.root.parentElement = t.field;
    t.field.kids.push(cal.root);
    const button = fakeEl('div', { 'data-press': 'clear' }, t.field);
    assert.equal(applyClear(button), true);
    assert.equal(t.text.textContent, 'Select date');
    assert.ok(!t.field.hasAttribute('data-time-part'));
    assert.equal(cal.root.getAttribute('data-cal-value'), '');
    assert.equal(cal.root.getAttribute('data-cal-end'), '');
    assert.ok(t.cols.every(c => c.opts.every(o => !o.hasAttribute('data-selected'))));
});

test('a disabled or read only picker keeps its value, and a click elsewhere clears nothing', () => {
    const t = playTime();
    t.text.textContent = 'Select time';
    pick(t, 0, 1); pick(t, 1, 2); pick(t, 2, 3);
    const button = fakeEl('div', { 'data-press': 'clear' }, t.field);
    t.field.setAttribute('aria-disabled', 'true');
    assert.equal(applyClear(button), false);
    t.field.removeAttribute('aria-disabled');
    t.field.setAttribute('readonly', '');
    assert.equal(applyClear(button), false);
    assert.equal(t.text.textContent, '01:02:03');
    assert.equal(applyClear(fakeEl('div')), false);
});

test('a picker has a clear button while Clearable is on, an Appearance of box or underline, and reports the clear to the host', () => {
    for (const id of ['antd-date-picker', 'antd-time-picker']) {
        const picker = get(id);
        assert.deepEqual(validateTemplateSchema(picker), [], id);
        assert.ok(layers(picker, { clearable: true }).includes('clearBox'));
        assert.ok(!layers(picker, { clearable: false }).includes('clearBox'));
        assert.deepEqual(picker.props.appearance.modes, ['box', 'underline']);
        assert.deepEqual(picker.tokenRoles.borderLeftWidth, { box: 'border-width', underline: 'border-width-none' });
        assert.equal(picker.tokenRoles.borderBottomWidth, 'border-width', 'the underline keeps its bottom side');
        assert.deepEqual(picker.tokenRoles.radius, { box: 'radius', underline: 'radius-none' });
        assert.deepEqual(picker.tokenRoles.bg, { box: 'bg', underline: 'transparent' });
    }
    const { jsx } = exportOf(get('antd-date-picker'), 'DatePicker');
    assert.match(jsx, /onClear\?: \(\) => void;/);
    assert.match(jsx, /onClick=\{\(\) => \{ onClear\?\.\(\); \}\}/);
});

import { previewFill } from '../src/prototype/fill-play.js';

test('the pointer over a star previews the rating up to it, and leaving the box takes the preview away', () => {
    const box = fakeEl('div', { 'data-fill-by': 'data-filled' });
    const stars = Array.from({ length: 4 }, () => fakeEl('span', {}, box));
    previewFill(stars[2], true);
    assert.deepEqual(stars.map(s => s.hasAttribute('data-fill-preview')), [true, true, true, false]);
    previewFill(stars[0], true);
    assert.deepEqual(stars.map(s => s.hasAttribute('data-fill-preview')), [true, false, false, false]);
    previewFill(stars[0], false);
    assert.ok(stars.every(s => !s.hasAttribute('data-fill-preview')));
    previewFill(fakeEl('div'), true);
    assert.equal(get('antd-rating-star').persistentStates.preview.tokens.fg, 'fg-filled');
});
