// Where a popup box sits on the canvas, relative to its root's top-left corner, for its placement. Play places the box with CSS (bottom: 100% and centred for
// `top`, the root's gap token between them); the canvas draws the same offset so the root keeps the trigger's size, the box being out of the flow.

/**
 * The box's offset for a placement, or null for a placement the canvas does not place yet (the box then stays in the flow).
 * @param {string} placement
 * @param {{ w: number, h: number }} root the root's size
 * @param {{ w: number, h: number }} box the popup box's size
 * @param {number} gap the root's gap token, between the trigger and the box
 * @returns {{ x: number, y: number } | null}
 */
export function popupOffsetOf(placement, root, box, gap) {
    if (placement === 'top') return { x: (root.w - box.w) / 2, y: -(box.h + gap) };
    return null;
}
