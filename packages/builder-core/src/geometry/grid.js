// Grid layout (pure): equal columns, 12 for desktop or 4 for mobile, chosen per frame. The canvas, Play and the export read the same
// column count, span and placement from here (docs/grid-plan.md).

export const GRID_COLUMNS = [12, 4];

/**
 * The column count of a grid frame: 12 unless it is set to 4. Any other value is a broken file and throws.
 * @param {any} n
 * @returns {number}
 */
export function gridColumnsOf(n) {
    const cols = n.gridCols ?? 12;
    if (!GRID_COLUMNS.includes(cols)) throw new RangeError(`gridCols must be 12 or 4, got ${cols}`);
    return cols;
}

/**
 * How many columns a child spans: a whole row when it has no colSpan, else its colSpan rounded and clamped to 1..cols.
 * @param {any} child
 * @param {number} cols
 */
export const colSpanOf = (child, cols) => (child.colSpan == null ? cols : Math.min(cols, Math.max(1, Math.round(child.colSpan))));

/**
 * The colSpan to store for a span: a whole row is stored as undefined (no key), never as the column count, so a frame changing
 * between 12 and 4 columns keeps its full rows full.
 * @param {number} span
 * @param {number} cols
 * @returns {number | undefined}
 */
export function colSpanPatch(span, cols) {
    const k = colSpanOf({ colSpan: span }, cols);
    return k === cols ? undefined : k;
}

/**
 * Where each in-flow child sits, from their order and spans: a child goes after the previous one on the row, or starts the next
 * row when its span does not fit. Columns and rows count from 0.
 * @param {any[]} children
 * @param {number} cols
 * @returns {{ col: number, row: number, span: number }[]}
 */
export function gridPlacement(children, cols) {
    let col = 0, row = 0;
    return children.map(child => {
        const span = colSpanOf(child, cols);
        if (col + span > cols) { col = 0; row++; }
        const at = { col, row, span };
        col += span;
        return at;
    });
}

/**
 * The width of one column: the inner width less the gutters, shared equally (1fr each).
 * @param {number} inner width inside the padding
 * @param {number} cols
 * @param {number} gutter
 */
export const gridColumnWidth = (inner, cols, gutter) => Math.max(0, (inner - gutter * (cols - 1)) / cols);

/**
 * The width of a child that spans columns: the columns it covers plus the gutters between them. The span owns this width.
 * @param {number} span
 * @param {number} colW
 * @param {number} gutter
 */
export const gridSpanWidth = (span, colW, gutter) => span * colW + (span - 1) * gutter;
