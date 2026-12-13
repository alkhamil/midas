// Ratio widths (a template's `ratio`): a slider's filled part is as wide as its share of the track. The node model has no percentage width, so the studio writes the share as px
// on the layer (the track's width less the thumbs' room, times the share) every time the props are written; the export writes the same share as a custom property and the
// stylesheet takes it of the same room. The share is computed here, once, for both.

/** Where `value` sits between `min` and `max`, from 0 to 1 (0 for an empty or backwards span, and for a value that is not a number). */
export function shareOf(value, min, max) {
    const span = Number(max) - Number(min);
    if (!(span > 0) || !Number.isFinite(Number(value))) return 0;
    return Math.min(1, Math.max(0, (Number(value) - Number(min)) / span));
}

/** The share a layer covers: from `from` to `to` on the scale, 0 when it would run backwards. */
export function ratioShare({ from, to, min, max }) {
    return Math.max(0, Math.round((shareOf(to, min, max) - shareOf(from, min, max)) * 1e6) / 1e6);
}

/**
 * The width in px of a layer that covers `ratioShare`: the share of the track's width less the room the thumbs take, to two decimals.
 * @param {{ from: number, to: number, min: number, max: number, total: number, reserve: number }} spec
 */
export function ratioPx({ from, to, min, max, total, reserve }) {
    return Math.round(ratioShare({ from, to, min, max }) * Math.max(0, total - reserve) * 100) / 100;
}
