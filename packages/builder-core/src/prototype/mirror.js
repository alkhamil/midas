// The text a box's selection writes into its owner (a Select's trigger), in Play: after an option is picked, the trigger shows that option's label. The
// box says which class holds the label (dom-tree.js `data-mirror-label`) and the trigger carries `data-mirror-to`; nothing here reads a template.

/**
 * A click on a selectable item in a mirrored box (Play): copies the item's label into the owner's mirror text. Runs after the toggle took the click.
 * @param {{ parentElement: any, hasAttribute(n: string): boolean }} root the toggle root that was clicked
 * @returns {boolean} whether the label was copied
 */
export function applyMirror(root) {
    const box = root.parentElement;
    const labelClass = box?.getAttribute?.('data-mirror-label');
    // Only an item that is now selected writes: a disabled item the click did not select leaves the text as it was.
    if (!labelClass || !root.hasAttribute('data-toggle-exclusive') || !root.hasAttribute(root.getAttribute('data-toggle'))) return false;
    const label = root.querySelector(`.${labelClass}`);
    const target = box.parentElement?.querySelector('[data-mirror-to]');
    if (!label || !target) return false;
    target.textContent = label.textContent;
    return true;
}
