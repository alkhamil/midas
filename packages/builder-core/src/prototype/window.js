// A windowed page list in Play (a Pagination's page numbers): a click on a number sets the page, and the items are labelled again from the window of that
// page (box-window.js), so the list keeps its slots. An ellipsis does nothing. The box says its window in data attributes (see dom-tree.js); nothing here reads a
// template.
import { clampPage, pageWindowOf } from '../behavior-engine/box-window.js';

/**
 * A click on a window item in Play: moves the box's page to the item's number and re-labels the items. Returns whether the click moved the page.
 * @param {{ closest(sel: string): any }} target
 * @returns {boolean}
 */
export function applyWindowPick(target) {
    const item = target.closest?.('[data-window-index]');
    const box = item?.closest('[data-window-max]');
    if (!item || !box) return false;
    const total = Number(box.getAttribute('data-window-total')), page = Number(box.getAttribute('data-window-page'));
    const picked = pageWindowOf(total, page)[Number(item.getAttribute('data-window-index'))];
    if (picked === null || picked === undefined || picked === page) return false;
    setWindowPage(box, clampPage(total, picked));
    return true;
}

/**
 * A click on an arrow of a windowed page list's root (first, previous, next, last): moves the page by that step, held within the pages. Returns whether the page moved.
 * @param {{ closest(sel: string): any }} target
 * @returns {boolean}
 */
export function applyPageStep(target) {
    const arrow = target.closest?.('[data-press="page"]');
    const box = arrow?.closest('[data-press-root]')?.querySelector('[data-window-max]');
    if (!box) return false;
    const total = Number(box.getAttribute('data-window-total')), page = Number(box.getAttribute('data-window-page'));
    const to = { first: 1, prev: page - 1, next: page + 1, last: total }[arrow.getAttribute('data-press-page')];
    const next = clampPage(total, to);
    if (next === page) return false;
    setWindowPage(box, next);
    return true;
}

/** Sets the box's page and brings each item in line with the window of that page: its label, whether it is active, and whether it is an ellipsis. */
function setWindowPage(box, page) {
    const total = Number(box.getAttribute('data-window-total'));
    box.setAttribute('data-window-page', String(page));
    // The root says where the page is (the derived states atStart and atEnd): the stylesheet mutes the arrows that cannot move.
    const root = box.closest('[data-press-root]');
    if (page <= 1) root?.setAttribute('data-at-start', ''); else root?.removeAttribute('data-at-start');
    if (page >= total) root?.setAttribute('data-at-end', ''); else root?.removeAttribute('data-at-end');
    const slots = pageWindowOf(total, page);
    const labelClass = box.getAttribute('data-window-label');
    for (const item of box.querySelectorAll(':scope > [data-window-index]')) {
        const value = slots[Number(item.getAttribute('data-window-index'))];
        const label = item.querySelector(`.${labelClass}`);
        if (label) label.textContent = value === null ? '…' : String(value);
        if (value === null) { item.setAttribute('disabled', ''); item.setAttribute('aria-disabled', 'true'); item.setAttribute('tabindex', '-1'); }
        else { item.removeAttribute('disabled'); item.removeAttribute('aria-disabled'); item.removeAttribute('tabindex'); }
        if (value !== null && value === page) item.setAttribute('data-active', ''); else item.removeAttribute('data-active');
    }
}
