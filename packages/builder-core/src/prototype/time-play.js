// A time panel in Play: a number picked in a column (an hour, a minute, a second) writes `HH:mm:ss` into the field the panel sits in, Now picks the current time, and OK closes the
// popup. The panel's root says the classes of its three columns and of its actions (dom-tree.js `data-time-cols`, `data-time-actions`); an option says its number
// (`data-value`). Element-like objects only.
import { composeField, closeField } from './date-field.js';

const pad = n => String(n).padStart(2, '0');

/** The three column elements of a panel, hours first. */
const columnsOf = panel => String(panel.getAttribute('data-time-cols') ?? '').split(',').filter(Boolean).map(cls => panel.querySelector(`.${cls}`));

/** The time the panel's selected options say, or empty while a column has none. */
function timeOf(panel) {
    const parts = columnsOf(panel).map(col => [...(col?.children ?? [])].find(o => o.hasAttribute('data-selected')));
    return parts.length === 3 && parts.every(Boolean) ? parts.map(o => o.getAttribute('data-value') ?? o.textContent).join(':') : '';
}

/**
 * Scrolls each column of a panel so its selected option is in the middle of the room the column shows (the top of the column for the first ones). The columns scroll
 * (overflow-y auto in Play and the export), so a long column shows part of its numbers and the choice is never out of sight.
 * @param {any} panel the time panel's root
 */
export function scrollTimePanel(panel) {
    for (const col of columnsOf(panel)) {
        const chosen = [...(col?.children ?? [])].find(o => o.hasAttribute('data-selected'));
        if (col && chosen) col.scrollTop = Math.max(0, chosen.offsetTop - (col.clientHeight - chosen.offsetHeight) / 2);
    }
}

/** Selects the option of each column that stands for a number, and none other. */
function select(panel, numbers) {
    columnsOf(panel).forEach((col, i) => [...(col?.children ?? [])].forEach((o, k) => { if (k === numbers[i]) o.setAttribute('data-selected', ''); else o.removeAttribute('data-selected'); }));
}

/**
 * A click in Play on a time panel. Returns whether it was one of the panel's.
 * @param {any} target the clicked element
 * @returns {boolean}
 */
export function applyTime(target) {
    const panel = target.closest?.('[data-time-panel]');
    if (!panel) return false;
    const field = panel.closest('[data-date-field]');
    const actionsClass = panel.getAttribute('data-time-actions');
    const actions = actionsClass ? panel.querySelector(`.${actionsClass}`) : null;
    if (actions?.contains(target)) {
        const index = [...actions.children].findIndex(b => b.contains(target));
        // Now is the first action, OK the last: any other is the designer's own.
        if (index === 0) { const now = new Date(); select(panel, [now.getHours(), now.getMinutes(), now.getSeconds()]); scrollTimePanel(panel); }
        else if (index < 0 || index !== actions.children.length - 1) return false;
        if (field) { field.setAttribute('data-time-part', timeOf(panel)); composeField(field); if (index > 0) closeField(field); }
        return true;
    }
    if (!target.closest('[data-time-option]') || !field) return false;
    field.setAttribute('data-time-part', timeOf(panel));
    composeField(field);
    return true;
}
