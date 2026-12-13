// A status-driven box (a slot with `statusBy`): the items take a status from their place and the owner's current index, as a stepper's steps do: the ones before it are
// completed, the one at it is current, the ones after are upcoming. An item the designer set to error keeps it. A negative index leaves every item as it is.

/**
 * The status each item of the box should have.
 * @param {number} current the owner's current index (0-based); a negative or non-numeric value means "leave the items alone"
 * @param {string[]} own the items' present statuses, in order
 * @returns {string[]}
 */
export function statusesByIndex(current, own) {
    if (!Number.isFinite(current) || current < 0) return own;
    return own.map((status, i) => (status === 'error' ? 'error' : i < current ? 'completed' : i === current ? 'current' : 'upcoming'));
}

/**
 * The filled flag of each item of a box that fills by a value (a rating's stars): the first `value` items are on, the rest off. A value that is not a number fills none; one above
 * the count fills all.
 * @param {number} value
 * @param {number} count how many items the box holds
 * @returns {boolean[]}
 */
export function filledByValue(value, count) {
    const n = Number.isFinite(value) ? Math.floor(value) : 0;
    return Array.from({ length: count }, (_, i) => i < n);
}
