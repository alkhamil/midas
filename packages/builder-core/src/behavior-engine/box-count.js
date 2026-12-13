// A count-driven box (a slot with `count`): the number of its items is a number prop. The count is a whole number of 0 or more; any other value (not set,
// NaN, negative, a fraction) is 0, so the box empties rather than guessing.

/** The item count a prop value asks for. */
export function countOf(value) {
    return Number.isFinite(value) && value >= 1 ? Math.floor(value) : 0;
}

/** The items to add or remove so a box holding `current` items shows `wanted`. */
export function countPlan(current, wanted) {
    const target = countOf(wanted);
    return { add: Math.max(0, target - current), remove: Math.max(0, current - target) };
}

/** The zero-padded number an item of a numbered box (a time column) is labelled with: its place from 0, in at least `pad` digits. */
export function numberedLabel(index, pad = 2) {
    return String(Math.max(0, Math.floor(index))).padStart(pad, '0');
}
