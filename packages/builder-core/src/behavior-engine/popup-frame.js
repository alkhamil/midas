// Where a popup box sits on the canvas, relative to its root's top-left corner, for its placement. Play places the box with CSS (the side's edge at 100% of the
// root, the root's gap token between them, centred or aligned to a corner); the canvas draws the same offset so the root keeps the trigger's size, the box being
// out of the flow. `auto` is measured by Play (popup.js) and draws as `top` on the canvas.

/**
 * The box's offset for a placement, or null for a placement the canvas does not place (no popup placement is left out).
 * @param {string} placement
 * @param {{ w: number, h: number }} root the root's size
 * @param {{ w: number, h: number }} box the popup box's size
 * @param {number} gap the root's gap token, between the trigger and the box
 * @returns {{ x: number, y: number } | null}
 */
export function popupOffsetOf(placement, root, box, gap) {
    const centreX = (root.w - box.w) / 2, centreY = (root.h - box.h) / 2;
    const above = -(box.h + gap), below = root.h + gap, left = -(box.w + gap), right = root.w + gap;
    switch (placement) {
        case 'top': case 'auto': return { x: centreX, y: above };
        case 'top-left': return { x: 0, y: above };
        case 'top-right': return { x: root.w - box.w, y: above };
        case 'bottom': return { x: centreX, y: below };
        case 'bottom-left': return { x: 0, y: below };
        case 'bottom-right': return { x: root.w - box.w, y: below };
        case 'left': return { x: left, y: centreY };
        case 'right': return { x: right, y: centreY };
        default: return null;
    }
}
