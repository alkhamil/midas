// A windowed page list (a Pagination's page numbers): at most 7 slots, the first and the last page at the ends, one page either side of the current one,
// and an ellipsis (null) where pages are left out. The item at each slot is a page number, or null for the ellipsis. Pure, so Play and the studio agree.

/** The slots a windowed list shows at most. */
export const WINDOW_MAX = 7;

/** The number of slots a windowed list of `count` pages shows: all of them, up to WINDOW_MAX. */
export function windowCountOf(count) {
    return Math.min(countOfPages(count), WINDOW_MAX);
}

/** The page the list is on: a whole number held within [1, count] (1 when it is not a number). */
export function clampPage(count, page) {
    const n = countOfPages(count);
    const p = Number.isFinite(page) ? Math.trunc(page) : 1;
    return Math.min(Math.max(p, 1), Math.max(n, 1));
}

/**
 * The page number of each slot of the window, in order (null is an ellipsis). Length is windowCountOf(count).
 * @param {number} count the number of pages
 * @param {number} page the current page (clamped)
 * @returns {(number | null)[]}
 */
export function pageWindowOf(count, page) {
    const n = countOfPages(count);
    if (n === 0) return [];
    const p = clampPage(n, page);
    if (n <= WINDOW_MAX) return Array.from({ length: n }, (_, i) => i + 1);
    if (p <= 4) return [1, 2, 3, 4, 5, null, n];
    if (p >= n - 3) return [1, null, n - 4, n - 3, n - 2, n - 1, n];
    return [1, null, p - 1, p, p + 1, null, n];
}

/** A page count as a whole number of 0 or more (anything else is 0). */
function countOfPages(count) {
    return Number.isFinite(count) && count >= 1 ? Math.floor(count) : 0;
}
