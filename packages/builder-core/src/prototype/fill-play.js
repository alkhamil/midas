// A fill-driven box in Play (a rating's stars): a click on an item fills the items up to it, and a click on the last filled item empties them all, so the value can be set and
// cleared. The box says which attribute the items' filled state is (dom-tree.js `data-fill-by`); nothing here reads a template. Element-like objects only.

/**
 * A click on an item of a fill box.
 * @param {any} target the clicked element
 * @returns {boolean} whether it was an item of a fill box
 */
export function applyFill(target) {
    const box = target.closest?.('[data-fill-by]');
    if (!box) return false;
    const attr = box.getAttribute('data-fill-by');
    const items = [...box.children];
    const at = items.findIndex(item => item.contains(target));
    if (at < 0) return false;
    // The item that ends the fill clears it: the same click again is "no rating".
    const next = at + 1 === items.filter(item => item.hasAttribute(attr)).length ? 0 : at + 1;
    items.forEach((item, i) => (i < next ? item.setAttribute(attr, '') : item.removeAttribute(attr)));
    return true;
}

/**
 * The pointer over an item of a fill box previews the rating: the items up to it show as filled (`data-fill-preview`, the stylesheet draws it as the filled state) until the pointer
 * leaves the box.
 * @param {any} target the element the pointer entered or left
 * @param {boolean} on true on entering an item, false on leaving the box
 */
export function previewFill(target, on) {
    const box = target.closest?.('[data-fill-by]');
    if (!box) return;
    const items = [...box.children];
    const at = on ? items.findIndex(item => item.contains(target)) : -1;
    items.forEach((item, i) => (i <= at ? item.setAttribute('data-fill-preview', '') : item.removeAttribute('data-fill-preview')));
}
