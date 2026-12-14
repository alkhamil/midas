// Token resolver (stage 4). Pure: the schema, the master's binding, the instance's selected mode per variable prop and the
// document's variables in, CSS custom properties and the unresolved tokens (with the reason) out. Nothing is guessed.
import { variableProps } from './registry.js';
import { dimensionOfGroup } from './validate-schema.js';
import { typographyCss, typographyOf } from './typography.js';
import { shadowCss } from '../geometry/format.js';

/** A variable name as it is matched: trimmed and lower case. Variables are named `<group>/<token>`, e.g. `button/bg`. */
const nameKey = (/** @type {unknown} */ name) => String(name ?? '').trim().toLowerCase();
/** The name a variable matches a token by: case and dashes do not count, so `button/icon-size` is the `iconSize` token. */
export const variableKey = (/** @type {unknown} */ name) => nameKey(name).replace(/-/g, '');

/**
 * The id of the variable named `name` in a collection, matched the way tokens are (variableKey); null when there is none.
 * @param {{ id: string, name: unknown, collectionId: string }[]} items
 * @param {string} collectionId
 * @param {string} name
 * @returns {string | null}
 */
export const variableIdNamed = (items, collectionId, name) => {
    const key = variableKey(name);
    const item = items.find(i => i.collectionId === collectionId && variableKey(i.name) === key);
    return item ? item.id : null;
};

/** `fontSize` -> `font-size`, `paddingX` -> `padding-x`. */
const kebab = (/** @type {string} */ token) => token.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();

/**
 * The CSS custom property a token is written to: `--<templateId>-<token in kebab-case>`.
 * @param {string} templateId
 * @param {string} token
 */
export const cssVarOf = (templateId, token) => `--${templateId}-${kebab(token)}`;
/** The collection whose modes are the theme (Light | Dark): every instance reads it in its own mode, whatever its template. */
export const THEME_COLLECTION = 'Semantic';

/** The variable a token is named: `<group>/<token in kebab-case>`, e.g. `button/icon-size` for `iconSize`. */

/**
 * A colour as its 6-digit form and its alpha in percent, the way the editor reads it (#rgb, #rgba, #rrggbb, #rrggbbaa).
 * @param {string} color
 * @returns {{ rgb: string, alpha: number } | null}
 */
export function splitColor(color) {
    const m = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(color);
    if (!m) return null;
    const h = m[1].length <= 4 ? m[1].split('').map(c => c + c).join('') : m[1];
    return { rgb: '#' + h.slice(0, 6).toLowerCase(), alpha: h.length === 8 ? Math.round(parseInt(h.slice(6, 8), 16) / 255 * 100) : 100 };
}

/**
 * The colour with its alpha multiplied by `percent` (the editor's arithmetic and rounding, so both draw the same colour).
 * @param {string} color
 * @param {number} percent
 * @returns {string | null}
 */
export function withOpacity(color, percent) {
    const split = splitColor(color);
    if (!split) return null;
    const a = Math.max(0, Math.min(100, Math.round(split.alpha * percent / 100)));
    return a < 100 ? split.rgb + Math.round(a / 100 * 255).toString(16).padStart(2, '0') : split.rgb;
}

/**
 * The value of an item, following aliases (an alias is `{ alias: itemId, opacity? }`). Each variable is read in the mode of its own
 * collection (`modeOf`): an alias that reaches another collection is read in that collection's mode, not the source's.
 * An alias's own opacity (below 100) is kept, outermost first, to be applied to the colour it reaches.
 * @param {any} item
 * @param {(collectionId: string) => string | null} modeOf the mode a collection is read in
 * @param {any[]} items
 * @param {Map<string, any> | null} [byId] items by id, when the caller resolves many tokens (one pass instead of a scan per alias)
 * @returns {{ item: any, value: unknown, opacities: number[] } | { reason: string }}
 */
export function valueIn(item, modeOf, items, byId = null) {
    const seen = new Set();
    /** @type {number[]} */
    const opacities = [];
    let current = item;
    for (;;) {
        if (seen.has(current.id)) return { reason: 'alias-cycle' };
        seen.add(current.id);
        const value = current.values?.[modeOf(current.collectionId)];
        if (value === undefined) return { reason: 'no-value-in-mode' };
        if (value && typeof value === 'object' && 'alias' in value) {
            if (typeof value.opacity === 'number' && value.opacity < 100) opacities.push(value.opacity);
            const next = byId ? byId.get(value.alias) : items.find((/** @type {any} */ i) => i.id === value.alias);
            if (!next) return { reason: 'alias-missing' };
            current = next;
            continue;
        }
        return { item: current, value, opacities };
    }
}

/**
 * The CSS text of a value of a kind, or null when the stored value does not fit the kind.
 * @param {string} kind
 * @param {unknown} value
 * @param {number[]} opacities alias opacities, outermost first (colours only)
 * @returns {string | null}
 */
function formatOf(kind, value, opacities) {
    if (kind === 'color') {
        if (typeof value !== 'string') return null;
        let text = value;
        for (const percent of [...opacities].reverse()) {
            const next = withOpacity(text, percent);
            if (next === null) return null;
            text = next;
        }
        return text;
    }
    if (kind === 'easing') return typeof value === 'string' ? value : null;
    if (typeof value !== 'number' || !Number.isFinite(value)) return null;
    if (kind === 'duration') return `${value}ms`;
    return kind === 'length' ? `${value}px` : String(value);
}

/** The box-shadow text of an effect list: its visible drop and inner shadows, or `none`. Null when the value is not a list of effects. */
function effectsCss(value) {
    if (!Array.isArray(value)) return null;
    const shadows = value.filter(e => e && e.visible !== false && (e.type === 'drop' || e.type === 'inner')).map(shadowCss);
    return shadows.length ? shadows.join(', ') : 'none';
}

/** A mode name as it is matched: trimmed and lower case. */
const modeKey = s => String(s ?? '').trim().toLowerCase();

/**
 * A stored value followed to its rest colour: the final literal and the collection names along the way
 * (the same mode name when a collection has it, else the first mode holding a value, else the first mode).
 * The rest colour must come through a Semantic variable; anything else is a provenance error.
 */
export function restOf(item, modeName, items, collections, guard = new Set(), trail = [], ops = []) {
    if (!item || guard.has(item.id)) return undefined;
    guard.add(item.id);
    const coll = collections.find(c => c.id === item.collectionId);
    const modes = coll?.modes ?? [];
    const modeId = modes.find(m => modeKey(m.name) === modeKey(modeName))?.id
        ?? modes.find(m => item.values?.[m.id] !== undefined)?.id ?? modes[0]?.id;
    const value = modeId === undefined ? undefined : item.values?.[modeId];
    const here = [...trail, coll?.name ?? null];
    if (typeof value === 'number' || typeof value === 'string' || (item.type === 'typography' && value && typeof value === 'object' && !('alias' in value)) || (item.type === 'effect' && Array.isArray(value))) {
        let text = value;
        for (let k = ops.length - 1; k >= 0; k--) {
            if (typeof text === 'string' && splitColor(text)) text = withOpacity(text, ops[k]);
        }
        return { literal: text, trail: here };
    }
    if (value && typeof value === 'object' && typeof value.alias === 'string') {
        if (value.opacity != null && value.opacity < 100) ops.push(value.opacity);
        return restOf(items.find(i => i.id === value.alias), modeName, items, collections, guard, here, ops);
    }
    return undefined;
}

/**
 * The lookups resolveTokens reads from a document's items: by id, and by collection and name key (a list, first first).
 * Built once per document, not per instance: a build per call was the cost of every instance in diagnoseDocument.
 * @param {any[]} items
 */
export function indexItems(items) {
    const byId = new Map(items.map(i => [i.id, i]));
    /** @type {Map<string, any[]>} */
    const byName = new Map();
    for (const i of items) {
        const k = `${i.collectionId} ${variableKey(i.name)}`;
        const list = byName.get(k);
        if (list) list.push(i); else byName.set(k, [i]);
    }
    return { byId, byName };
}

/**
 * Resolves the base tokens of a template for one instance.
 * @param {import('../templates/schema.js').TemplateSchema} template
 * @param {{ variables: Record<string, string | null> }} binding the master's binding
 * @param {Record<string, string | null | undefined>} selectedModes the instance's selected mode per variable prop, and per collection id for a collection that is no dimension (the theme)
 * @param {{ collections?: any[], items?: any[] }} variables the document's variables
 * @returns {{ vars: Record<string, string>, unresolved: { token: string, dimension: string | null, reason: string }[] }}
 */
export function resolveTokens(template, binding, selectedModes, variables, index = null) {
    const collections = variables?.collections || [];
    /** @type {any[]} */
    const items = variables?.items || [];
    /** @type {Record<string, string>} */
    const vars = {};
    /** @type {{ token: string, dimension: string | null, reason: string }[]} */
    const unresolved = [];
    const props = Object.fromEntries(variableProps(template));
    const { byId, byName } = index ?? indexItems(items);
    // The mode a collection is read in: the instance's mode of the dimension bound to it, else the collection's first mode.
    const modeOf = collectionId => {
        const dimension = Object.keys(binding.variables || {}).find(d => binding.variables[d] === collectionId);
        if (dimension && selectedModes[dimension]) return selectedModes[dimension];
        // A collection that is no dimension of the template (the theme, Semantic) is read in the mode the caller names by the collection's id, else its first mode.
        if (selectedModes[collectionId]) return selectedModes[collectionId];
        return collections.find(c => c.id === collectionId)?.modes?.[0]?.id ?? null;
    };
    for (const [group, names] of Object.entries(template.tokens)) {
        const dimension = dimensionOfGroup(group, template.props);
        for (const token of names) {
            /** @param {string} reason */
            const miss = reason => unresolved.push({ token, dimension, reason });
            const kind = Object.hasOwn(template.tokenKinds, token) ? template.tokenKinds[token] : null;
            if (!kind) { miss('no-kind'); continue; }
            if (!dimension || !props[dimension]) { miss('no-dimension'); continue; }
            const collectionId = binding.variables?.[dimension] ?? null;
            if (!collectionId) { miss('dimension-unbound'); continue; }
            const collection = collections.find(c => c.id === collectionId);
            if (!collection) { miss('collection-missing'); continue; }
            const mode = selectedModes[dimension] ?? null;
            if (mode === null) { miss('no-mode-selected'); continue; }
            if (!collection.modes?.some((/** @type {{ id: string }} */ m) => m.id === mode)) { miss('mode-missing'); continue; }
            const named = byName.get(`${collection.id} ${variableKey(token)}`) ?? [];
            if (named.length === 0) { miss('no-variable'); continue; }
            if (named.length > 1) { miss('ambiguous'); continue; }
            // A typography token is a whole style: one custom property per member, each in the mode the collection is read in.
            if (kind === 'typography') {
                if (named[0].type !== 'typography') { miss('type-mismatch'); continue; }
                const { style, problems } = typographyOf(variables, named[0], coll => modeOf(coll.id));
                if (!style) { miss(problems[0]); continue; }
                for (const [css, text] of Object.entries(typographyCss(style))) vars[`${cssVarOf(template.id, token)}-${css}`] = text;
                continue;
            }
            const found = valueIn(named[0], modeOf, items, byId);
            if ('reason' in found) { miss(found.reason); continue; }
            const wanted = kind === 'color' ? 'color' : kind === 'effect' ? 'effect' : kind === 'easing' ? 'string' : 'number';
            if (named[0].type !== wanted || found.item.type !== wanted) { miss('type-mismatch'); continue; }
            const text = kind === 'effect' ? effectsCss(found.value) : formatOf(kind, found.value, found.opacities);
            if (text === null) { miss('invalid-value'); continue; }
            vars[cssVarOf(template.id, token)] = text;
        }
    }
    return { vars, unresolved };
}

/**
 * The resolved number of a single length token, read in each bound collection's first mode (the single-step
 * contract: one value in every mode). Null when the token cannot be resolved (unbound dimension, missing collection
 * or variable, a non-number at the end of the alias chain). The outline geometry reads the border and outline
 * widths this way, so canvas, Play and export derive them from the same variables.
 * @param {import('../templates/schema.js').TemplateSchema} template
 * @param {{ variables: Record<string, string | null> }} binding the master's binding
 * @param {{ collections?: any[], items?: any[] }} variables the document's variables
 * @param {string} token
 * @returns {number | null}
 */
export function tokenValueOf(template, binding, variables, token) {
    const collections = variables?.collections || [];
    const group = Object.keys(template.tokens || {}).find(g => (template.tokens[g] || []).includes(token));
    const dimension = group ? dimensionOfGroup(group, template.props) : null;
    const collectionId = dimension ? binding.variables?.[dimension] ?? null : null;
    if (!collectionId || !collections.some(c => c.id === collectionId)) return null;
    const named = (variables?.items || []).filter(i => i.collectionId === collectionId && variableKey(i.name) === variableKey(token));
    if (named.length !== 1 || named[0].type !== 'number') return null;
    const modeOf = (/** @type {string} */ cid) => collections.find(c => c.id === cid)?.modes?.[0]?.id ?? null;
    const found = valueIn(named[0], modeOf, variables?.items || []);
    if ('reason' in found || typeof found.value !== 'number' || !Number.isFinite(found.value)) return null;
    return found.value;
}
