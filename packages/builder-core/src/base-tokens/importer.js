// Base token importer (pure). Reads a token JSON in the Figma variables shape — a list where each item is one collection
// with one mode (`{ "<Collection>": { modes: { "<Mode>": nested groups of { $type, $value } } } }`) — and turns it into
// resolved token sources. No component-specific code: every collection is parsed the same way, and references (`{a.b.c}`)
// resolve by path against the parsed sources (same collection first, then the others in source order). Unresolved refs are
// reported, never replaced with literals.
import ANT_MAP from './ant-map.json' with { type: 'json' };
import SIZES from './antd-sizes.json' with { type: 'json' };
import TEXT_STYLES from './text-styles.json' with { type: 'json' };
export { ANT_MAP, SIZES };
export const SOURCE_ORDER = ['Primitives', 'Semantic', 'Size', 'Typography'];

/** The variable type a token `$type` becomes; null when the JSON type has no variable kind. */
export const VARIABLE_TYPE = { color: 'color', float: 'number', string: 'string', boolean: 'boolean' };

/**
 * One deterministic sanitize rule for token names: a comma is a decimal point (`stroke/1,5` -> `stroke/1.5`), `%`
 * becomes `pct` (`disabled-5%` -> `disabled-5pct`), a space becomes a dash (`line height` -> `line-height`).
 * @param {string} path the slash-joined token path
 * @returns {{ name: string, renamed: boolean }}
 */
export function sanitizeTokenName(path) {
    const name = path.replace(/,/g, '.').replace(/%/g, 'pct').replace(/ /g, '-');
    return { name, renamed: name !== path };
}

/**
 * A colour literal as the studio reads it: lower-case hex, with the alpha in the hex (#rrggbbaa) when it is below 1. The token JSON
 * may write a colour as rgb() or rgba(); the studio reads neither.
 * @param {unknown} value
 * @returns {unknown} the hex text, or the value itself when it is not a colour text
 */
export function colorLiteral(value) {
    if (typeof value !== 'string') return value;
    const text = value.trim();
    const fn = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(text);
    if (!fn) return text.startsWith('#') ? text.toLowerCase() : value;
    const byte = (/** @type {string | number} */ v) => Math.min(255, Math.max(0, Math.round(Number(v)))).toString(16).padStart(2, '0');
    const alpha = fn[4] === undefined ? 1 : Number(fn[4]);
    return '#' + byte(fn[1]) + byte(fn[2]) + byte(fn[3]) + (alpha < 1 ? byte(alpha * 255) : '');
}

/**
 * Parses the token JSON into sources. Entries with the same collection name merge into one collection with one entry
 * per mode; groups flatten to slash paths; names are sanitized (the reverse map is kept for the report).
 * @param {unknown} data the parsed token JSON (a list of single-collection items)
 * @returns {{ sources: { name: string, modes: Record<string, { path: string, type: string, raw: unknown }[]> }[], renames: [string, string][], unknownTypes: { collection: string, mode: string, path: string, type: unknown }[] }}
 */
export function parseTokenJson(data) {
    const list = Array.isArray(data) ? data : [data];
    /** @type {Map<string, { name: string, modes: Record<string, { path: string, type: string, raw: unknown }[]> }>} */
    const sources = new Map();
    /** @type {[string, string][]} */
    const renames = [];
    /** @type {{ collection: string, mode: string, path: string, type: unknown }[]} */
    const unknownTypes = [];
    for (const entry of list) {
        if (!entry || typeof entry !== 'object') continue;
        for (const [collection, cv] of Object.entries(entry)) {
            const modes = cv && typeof cv === 'object' && cv.modes && typeof cv.modes === 'object' ? cv.modes : null;
            if (!modes) continue;
            let source = sources.get(collection);
            if (!source) { source = { name: collection, modes: {} }; sources.set(collection, source); }
            for (const [mode, tree] of Object.entries(modes)) {
                const tokens = source.modes[mode] ?? (source.modes[mode] = []);
                const seen = new Map(tokens.map(t => [t.path, t]));
                const walk = (/** @type {any} */ node, /** @type {string[]} */ path) => {
                    if (!node || typeof node !== 'object') return;
                    if (path.length && ('$value' in node)) {
                        const rawPath = path.join('/');
                        const { name, renamed } = sanitizeTokenName(rawPath);
                        if (renamed) renames.push([`${collection}/${rawPath}`, `${collection}/${name}`]);
                        const type = VARIABLE_TYPE[/** @type {string} */ (node.$type)] ?? null;
                        if (!type) { unknownTypes.push({ collection, mode, path: name, type: node.$type }); return; }
                        const raw = type === 'color' ? colorLiteral(node.$value) : node.$value;
                        const token = { path: name, type, raw };
                        if (seen.has(name)) seen.get(name).raw = raw;
                        else { seen.set(name, token); tokens.push(token); }
                        return;
                    }
                    for (const [key, child] of Object.entries(node)) {
                        if (!key.startsWith('$')) walk(child, [...path, key]);
                    }
                };
                walk(tree, []);
            }
        }
    }
    return { sources: [...sources.values()], renames, unknownTypes };
}

/** @param {unknown} value */
const refOf = value => typeof value === 'string' ? /^\{(.+)\}$/.exec(value.trim())?.[1] ?? null : null;

/**
 * Resolves every token reference to the variable it points at. A ref `{a.b.c}` names a slash path; it is looked up in
 * the token's own collection first, then in the other sources in source order. Exactly one holder must match; none or
 * several report the ref as unresolved.
 * @param {{ name: string, modes: Record<string, { path: string, type: string, raw: unknown }[]> }[]} sources
 * @param {string[]} [only] the collections refs may resolve against (defaults to all parsed sources)
 * @returns {{ unresolved: { collection: string, mode: string, path: string, ref: string }[] }} the tokens carry `resolved`
 */
export function resolveTokenRefs(sources, only = sources.map(s => s.name)) {
    /** @type {Map<string, { collection: string, path: string }[]>} */
    const holders = new Map();
    for (const source of sources) {
        if (!only.includes(source.name)) continue;
        const paths = new Set();
        for (const tokens of Object.values(source.modes)) for (const t of tokens) paths.add(t.path);
        for (const path of paths) {
            const list = holders.get(path) ?? [];
            list.push({ collection: source.name, path });
            holders.set(path, list);
        }
    }
    /** @type {{ collection: string, mode: string, path: string, ref: string }[]} */
    const unresolved = [];
    const order = (name, a, b) => (a.collection === name ? 0 : 1) - (b.collection === name ? 0 : 1)
        || SOURCE_ORDER.indexOf(a.collection) - SOURCE_ORDER.indexOf(b.collection);
    for (const source of sources) {
        for (const [mode, tokens] of Object.entries(source.modes)) {
            for (const token of tokens) {
                const ref = refOf(token.raw);
                if (!ref) { token.resolved = { kind: 'literal', value: token.raw }; continue; }
                const path = sanitizeTokenName(ref.replace(/\./g, '/')).name;
                const found = (holders.get(path) ?? []).sort((a, b) => order(source.name, a, b));
                if (found.length !== 1) { unresolved.push({ collection: source.name, mode, path: token.path, ref }); continue; }
                token.resolved = { kind: 'ref', collection: found[0].collection, path: found[0].path };
            }
        }
    }
    return { unresolved };
}


/** A resolved literal or alias target: `{ collection, name, type }`, or null when it cannot become a variable. */
function targetOf(sourcesByName, collection, path, mode, guard = []) {
    const key = `${collection}/${mode}/${path}`;
    if (guard.includes(key)) return null;
    const source = sourcesByName.get(collection);
    const token = source?.modes[mode]?.find(t => t.path === path);
    if (!token || !token.resolved) return null;
    if (token.resolved.kind === 'literal') return { collection, name: path, type: token.type, literal: token.raw };
    const next = correspondingMode(sourcesByName, token.resolved.collection, token.resolved.path, mode);
    if (!next) return null;
    return targetOf(sourcesByName, token.resolved.collection, token.resolved.path, next, [...guard, key]);
}

/** The JSON mode a ref target is read in: the same mode name when the target has it, else the one mode holding the path. */
function correspondingMode(sourcesByName, collection, path, mode) {
    const modes = sourcesByName.get(collection)?.modes ?? {};
    if (modes[mode]?.some(t => t.path === path)) return mode;
    const holders = Object.keys(modes).filter(m => modes[m].some(t => t.path === path));
    if (holders.length === 1) return holders[0];
    return null;
}

/**
 * Builds the base variable plan from parsed token sources through the Ant-name mapping. Primitives and Typography keep
 * the JSON names as literals (plus declared Primitive literals in the mapping, e.g. the transparent colour); Semantic
 * colors use Ant global names as aliases into the JSON, with an optional opacity on the alias; the size scale comes from
 * the static antd table (antd-sizes.json), never from the JSON Size collection. Every mapping ref must resolve, or the
 * build throws naming it (an unmappable name belongs in the mapping as derived or needs-value, never as a silent literal).
 * @param {{ sources: { name: string, modes: Record<string, { path: string, type: string, raw: unknown }[]> }[], renames: [string, string][], unknownTypes: unknown[] }} parsed
 * @param {any} [antMap] the mapping (defaults to the bundled ant-map.json)
 * @param {any} [sizes] the static antd size table (defaults to the bundled antd-sizes.json)
 * @returns {{ collections: { name: string, modes: string[] }[], items: { collection: string, name: string, type: string, values: Record<string, { literal: unknown } | { alias: { collection: string, name: string } } | { needsValue: true, note: string }> }[], report: { created: string[], derived: { name: string, reason: string }[], needsValue: { name: string, reason: string }[], renamed: [string, string][], unresolved: { collection: string, mode: string, path: string, ref: string }[] } }}
 */
/**
 * The Motion and ZIndex collections of the mapping: each collection holds one mode and its items. A duration is a number of milliseconds
 * (type number), an easing is CSS timing text (type string), a z-index is a plain number (type number). Throws on any other value.
 * @param {any} antMap
 * @returns {{ collections: { name: string, modes: string[] }[], items: { collection: string, name: string, type: string, values: Record<string, { literal: unknown }> }[] }}
 */
export function staticPlan(antMap) {
    const collections = [], items = [];
    for (const [collection, spec] of [...Object.entries(antMap.Motion ?? {}), ...Object.entries(antMap.ZIndex ?? {})]) {
        collections.push({ name: collection, modes: [spec.mode] });
        for (const [name, value] of Object.entries(spec.items)) {
            const duration = typeof value === 'number' && Number.isFinite(value) && value >= 0;
            if (!duration && typeof value !== 'string') throw new Error(`Base variables: ${collection}/${name} must be a duration (ms) or an easing (CSS text)`);
            items.push({ collection, name, type: duration ? 'number' : 'string', values: { [spec.mode]: { literal: value } } });
        }
    }
    return { collections, items };
}

/** Throws for an unknown mapping section: the mapping only covers Primitives, Semantic, Typography, Effects, Motion and ZIndex. */
function failSection(/** @type {string} */ section) { throw new Error(`Base variables: unknown mapping section "${section}"`); }
export function buildBasePlan(parsed, antMap = ANT_MAP, sizes = SIZES) {
    for (const section of Object.keys(antMap)) {
        if (!['Primitives', 'Semantic', 'Typography', 'Effects', 'Motion', 'ZIndex'].includes(section)) failSection(section);
    }
    const only = SOURCE_ORDER.filter(n => parsed.sources.some(s => s.name === n));
    const { unresolved } = resolveTokenRefs(parsed.sources, only);
    const inScope = unresolved.filter(u => only.includes(u.collection));
    const sourcesByName = new Map(parsed.sources.map(s => [s.name, s]));
    /** @type {{ collection: string, name: string, type: string, values: Record<string, any> }[]} */
    const items = [];
    /** @type {{ name: string, reason: string }[]} */
    const derived = [], needsValue = [];
    const fail = (/** @type {string} */ what) => { throw new Error(`Base variables: ${what}`); };
    // Declared Primitive literals (e.g. the transparent colour): they join the source so mappings can alias them,
    // and pushRaw emits them with the rest. Flagged derived in the report.
    for (const extra of antMap.Primitives.derived ?? []) {
        const src = sourcesByName.get(antMap.Primitives.source);
        const mode = antMap.Primitives.modes[0];
        const tokens = src?.modes[mode];
        if (!src || !tokens || tokens.some(t => t.path === extra.name)) fail(`Base variables: Primitives derived "${extra.name}" has no source mode or already exists`);
        tokens.push({ path: extra.name, type: extra.type, raw: extra.literal, resolved: { kind: 'literal', value: extra.literal } });
        derived.push({ name: `Primitives/${extra.name}`, reason: extra.reason });
    }
    /** Follows a mapping ref to the generated variable it aliases, or records why it cannot. Like a token ref, the path is looked up in its own source first, then in the other sources. */
    const aliasTo = (/** @type {string} */ collection, /** @type {string} */ mode, /** @type {string} */ path, /** @type {string} */ owner) => {
        const ordered = [collection, ...only.filter(n => n !== collection)];
        const holder = ordered.find(name => (sourcesByName.get(name)?.modes[mode] ?? []).some(t => t.path === path))
            ?? ordered.find(name => Object.values(sourcesByName.get(name)?.modes ?? {}).some(tokens => tokens.some(t => t.path === path)));
        if (!holder) fail(`${owner} points at missing ${collection}/${mode}/${path}`);
        const useMode = (sourcesByName.get(holder)?.modes[mode] ?? []).some(t => t.path === path) ? mode : Object.keys(sourcesByName.get(holder)?.modes ?? {})[0];
        const target = targetOf(sourcesByName, holder, path, useMode);
        if (!target) { needsValue.push({ name: owner, reason: `no literal behind ${collection}/${path}` }); return null; }
        return target;
    };
    const pushRaw = (/** @type {string} */ collection, /** @type {string} */ mode) => {
        for (const token of sourcesByName.get(collection)?.modes[mode] ?? []) {
            items.push({ collection, name: token.path, type: token.type, values: { [mode]: { literal: token.raw } } });
        }
    };
    // Primitives and Typography: raw data, one item per token.
    for (const mode of antMap.Primitives.modes) pushRaw(antMap.Primitives.source, mode);
    for (const mode of antMap.Typography.modes) pushRaw(antMap.Typography.source, mode);
    // Semantic colors: Ant names as aliases into the JSON values.
    {
        const section = 'Semantic', wantType = 'color';
        const map = antMap[section];
        for (const [antName, entry] of Object.entries(map.items)) {
            const values = {};
            for (const mode of map.modes) {
                const jsonMode = map.jsonModes ? map.jsonModes[mode] : mode;
                if (entry.needsValue) { values[mode] = { needsValue: true, note: entry.reason ?? 'no fitting JSON value' }; continue; }
                const target = aliasTo(map.source, jsonMode, entry[mode], `${section}/${antName}.${mode}`);
                if (!target) { values[mode] = { needsValue: true, note: `no literal behind ${map.source}/${entry[mode]}` }; continue; }
                if (target.type !== wantType) fail(`${section}/${antName} reaches a ${target.type}, not a ${wantType}`);
                values[mode] = { alias: { collection: target.collection, name: target.name }, ...(typeof entry.opacity === 'number' ? { opacity: entry.opacity } : {}) };
            }
            items.push({ collection: section, name: antName, type: wantType, values });
            const owner = `${section}/${antName}`;
            if (entry.derived) derived.push({ name: owner, reason: entry.role });
            if (Object.values(values).some(v => v.needsValue)) needsValue.push({ name: owner, reason: entry.reason ?? entry.role ?? 'unresolved chain' });
        }
    }
    // Static sizes: antd numbers. Semantic tokens alias Primitives steps; a step with no JSON match is added
    // as a derived primitive and listed in the report.
    const primBase = sourcesByName.get(antMap.Primitives.source)?.modes[antMap.Primitives.modes[0]] ?? [];
    // Line heights: px floats from the token JSON Typography table, paired by fontSize step. An antd-named Semantic
    // token aliases the line-height step of its fontSize; a fontSize with no table entry uses the nearest lower step
    // and is flagged derived. antd supplies the names only; every value comes from the JSON.
    const tySource = antMap.Typography.source, tyMode = antMap.Typography.modes[0];
    const lhSteps = (sourcesByName.get(tySource)?.modes[tyMode] ?? []).flatMap(t => {
        const m = /^font\/line-height\/(\d+)$/.exec(t.path);
        return m ? [Number(m[1])] : [];
    }).sort((a, b) => a - b);
    /** The JSON line-height step a fontSize pairs to: the exact key, else the nearest lower one. */
    const lhStepOf = (/** @type {number} */ fontSize, /** @type {string} */ owner) => {
        if (lhSteps.includes(fontSize)) return fontSize;
        const lower = lhSteps.filter(s => s < fontSize);
        if (!lower.length) fail(`${owner} pairs fontSize ${fontSize}, below every JSON line-height step`);
        return lower[lower.length - 1];
    };
    for (const [antName, spec] of Object.entries(sizes)) {
        if (typeof spec.fontSize === 'number') {
            if (spec.collection !== 'Semantic') fail(`Sizes/${antName} must name a Semantic line height`);
            const step = lhStepOf(spec.fontSize, `Sizes/${antName}`);
            const stepName = `font/line-height/${step}`;
            if (!(sourcesByName.get(tySource)?.modes[tyMode] ?? []).some(t => t.path === stepName)) fail(`Sizes/${antName} pairs ${stepName}, which the JSON Typography table has not`);
            const values = {};
            for (const mode of antMap.Semantic.modes) values[mode] = { alias: { collection: 'Typography', name: stepName } };
            items.push({ collection: 'Semantic', name: antName, type: 'number', values });
            if (spec.derived === true || step !== spec.fontSize) derived.push({ name: `Semantic/${antName}`, reason: step !== spec.fontSize ? `nearest lower JSON step ${step} for fontSize ${spec.fontSize} (${spec.source})` : `paired to an extrapolated font size (${spec.source})` });
            continue;
        }
        if (spec.collection !== 'Semantic' || typeof spec.value !== 'number' || typeof spec.primitive !== 'string') fail(`Sizes/${antName} must name a Semantic number and its primitive step`);
        // A size derived from another (the clear icon is the icon size minus 2) names its source and its offset, and the value must be exactly that.
        if (spec.from !== undefined) {
            const base = sizes[spec.from];
            if (typeof base?.value !== 'number') fail(`Sizes/${antName} derives from "${spec.from}", which is not a size`);
            if (typeof spec.offset !== 'number') fail(`Sizes/${antName} derives from "${spec.from}" and needs an offset`);
            if (spec.value !== base.value + spec.offset) fail(`Sizes/${antName} says ${spec.value} but ${spec.from} ${base.value} ${spec.offset < 0 ? '-' : '+'} ${Math.abs(spec.offset)} is ${base.value + spec.offset}`);
            if (spec.derived !== true) fail(`Sizes/${antName} is derived from "${spec.from}", so it must be flagged derived`);
        }
        const have = primBase.find(t => t.path === spec.primitive);
        if (have && have.raw !== spec.value) fail(`Sizes/${antName} wants ${spec.value} but Primitives/${spec.primitive} is ${have.raw}`);
        if (!have && !items.some(i => i.collection === 'Primitives' && i.name === spec.primitive)) {
            items.push({ collection: 'Primitives', name: spec.primitive, type: 'number', values: { [antMap.Primitives.modes[0]]: { literal: spec.value } } });
            derived.push({ name: `Primitives/${spec.primitive}`, reason: `antd size step ${spec.value} (no JSON match; ${spec.source})` });
        }
        const values = {};
        for (const mode of antMap.Semantic.modes) values[mode] = { alias: { collection: 'Primitives', name: spec.primitive } };
        items.push({ collection: 'Semantic', name: antName, type: 'number', values });
        if (spec.derived) derived.push({ name: `Semantic/${antName}`, reason: `extrapolated antd size (${spec.source})` });
    }
    // Effects: lists of drop and inner shadows the JSON export cannot hold (Figma variables have no effect type). The mapping declares the Primitives and
    // the Semantic names that alias them; both come last, so a rebuild writes them after everything the token JSON and the sizes make.
    if (antMap.Effects) {
        const { primitives = {}, items: named = {} } = antMap.Effects;
        for (const [name, list] of Object.entries(primitives)) {
            if (!Array.isArray(list)) fail(`Effects primitive "${name}" must be a list of effects`);
            items.push({ collection: 'Primitives', name, type: 'effect', values: { [antMap.Primitives.modes[0]]: { literal: structuredClone(list) } } });
        }
        for (const [antName, entry] of Object.entries(named)) {
            if (!Array.isArray(primitives[entry.primitive])) fail(`Effects/${antName} names the primitive "${entry.primitive}", which the Effects section does not hold`);
            const values = {};
            for (const mode of antMap.Semantic.modes) values[mode] = { alias: { collection: 'Primitives', name: entry.primitive } };
            items.push({ collection: 'Semantic', name: antName, type: 'effect', values });
        }
    }
    // Motion: the global Duration and Easing collections (docs/prioritas-p0-p3.md §3.2). Static values, no JSON, so they come last too.
    const motion = staticPlan(antMap);
    items.push(...motion.items);
    const created = [...new Set(items.map(i => `${i.collection}/${i.name}`))];
    return { collections: [...['Primitives', 'Semantic', 'Typography'].map(name => ({ name, modes: antMap[name].modes })), ...motion.collections], items, report: { created, derived, needsValue, renamed: parsed.renames, unresolved: inScope } };
}

/**
 * The plan stored in the committed snapshot, validated. The snapshot holds exactly what `buildBasePlan` returned
 * (collections, items with symbolic aliases, report), so the studio applies it without the token JSON or the importer.
 * @param {{ collections?: any, items?: any, report?: any }} snapshot
 */
export function planFromSnapshot(snapshot) {
    const fail = (/** @type {string} */ what) => { throw new Error(`Base snapshot: ${what}`); };
    if (!snapshot || typeof snapshot !== 'object') fail('is not an object');
    if (!Array.isArray(snapshot.collections) || !snapshot.collections.every(c => typeof c?.name === 'string' && Array.isArray(c.modes))) fail('collections must name their modes');
    if (!Array.isArray(snapshot.items) || !snapshot.items.every(i => typeof i?.collection === 'string' && typeof i?.name === 'string' && typeof i?.type === 'string' && i?.values && typeof i.values === 'object')) fail('items must name a collection, a name, a type and mode values');
    if (!snapshot.report || typeof snapshot.report !== 'object') fail('has no report');
    // The Semantic text styles (scripts/build-text-styles.js) join the snapshot: their Primitives and aliases are raw data too.
    const names = new Set(snapshot.items.map(i => `${i.collection}/${i.name}`));
    const clash = TEXT_STYLES.items.find(i => names.has(`${i.collection}/${i.name}`));
    if (clash) fail(`text style ${clash.collection}/${clash.name} is already in the snapshot`);
    return {
        collections: snapshot.collections,
        items: [...snapshot.items, ...TEXT_STYLES.items],
        report: { ...snapshot.report, derived: [...snapshot.report.derived, ...TEXT_STYLES.report.derived] },
    };
}

/**
 * Applies a base plan to a variable store (`{ collections, items }`, the document shape). Idempotent: a second run
 * creates nothing — existing collections keep their ids and modes, existing variables are never overwritten or renamed,
 * only missing mode values are filled. Runs synchronously in one pass, so the caller can wrap it in one undo step.
 * @param {{ collections: any[], items: any[] }} store
 * @param {{ collections: { name: string, modes: string[] }[], items: { collection: string, name: string, type: string, values: Record<string, any> }[] }} plan
 * @param {() => string} uid the id maker
 * @returns {{ collections: number, items: number, modes: number, aliases: number }}
 */
export function applyBasePlan(store, plan, uid) {
    const stats = { collections: 0, items: 0, modes: 0, aliases: 0 };
    const keyOf = (/** @type {unknown} */ name) => String(name ?? '').trim().toLowerCase().replace(/-/g, '');
    const collByName = new Map(store.collections.map(c => [c.name, c]));
    for (const wanted of plan.collections) {
        let coll = collByName.get(wanted.name);
        if (!coll) { coll = { id: uid(), name: wanted.name, modes: [] }; store.collections.push(coll); collByName.set(wanted.name, coll); stats.collections++; }
        for (const mode of wanted.modes) {
            if (!coll.modes.some(m => m.name === mode)) { coll.modes.push({ id: uid(), name: mode }); stats.modes++; }
        }
    }
    const exactByKey = new Map(store.items.map(i => [i.collectionId + '|' + i.name, i]));
    const itemByKey = new Map(store.items.map(i => [i.collectionId + '|' + keyOf(i.name), i]));
    // An exact name wins (`spacing/-6` is not `spacing/6`); the normalized key only catches case variants.
    const findItem = (/** @type {string} */ collectionId, /** @type {string} */ name) => exactByKey.get(collectionId + '|' + name) ?? itemByKey.get(collectionId + '|' + keyOf(name));
    const modeIdOf = (/** @type {any} */ coll, /** @type {string} */ mode) => coll.modes.find(m => m.name === mode)?.id;
    // First literals and placeholders, so aliases always find their targets.
    for (const wanted of plan.items) {
        const coll = collByName.get(wanted.collection);
        if (!coll) continue;
        // An exact name decides creation (`spacing/-6` is its own variable); normalized keys only resolve alias targets.
        let item = exactByKey.get(coll.id + '|' + wanted.name);
        if (!item) { item = { id: uid(), collectionId: coll.id, name: wanted.name, type: wanted.type, values: {} }; store.items.push(item); exactByKey.set(coll.id + '|' + item.name, item); itemByKey.set(coll.id + '|' + keyOf(item.name), item); stats.items++; }
        if (item.type !== wanted.type) continue;
        for (const [mode, value] of Object.entries(wanted.values)) {
            const id = modeIdOf(coll, mode);
            if (!id || item.values[id] !== undefined) continue;
            if (value.needsValue) { item.needsValue = true; }
            else if (value.literal !== undefined) item.values[id] = structuredClone(value.literal);
        }
    }
    for (const wanted of plan.items) {
        const coll = collByName.get(wanted.collection);
        if (!coll) continue;
        const item = findItem(coll.id, wanted.name);
        if (!item || item.type !== wanted.type) continue;
        for (const [mode, value] of Object.entries(wanted.values)) {
            const id = modeIdOf(coll, mode);
            if (!id || item.values[id] !== undefined || !value.alias) continue;
            const targetColl = collByName.get(value.alias.collection);
            const target = targetColl && findItem(targetColl.id, value.alias.name);
            if (target && target.type === item.type && target.id !== item.id) {
                const applied = { alias: target.id };
                if (typeof value.opacity === 'number') applied.opacity = value.opacity;
                item.values[id] = applied;
                stats.aliases++;
            }
        }
    }
    fillUnplannedModes(store, plan, collByName, findItem, modeIdOf, stats);
    return stats;
}
/**
 * A collection the file already had may carry modes the plan does not name (the fixture lineage's Base on
 * Semantic). Those modes would stay valueless, and the default reading mode then resolves nothing: Play and the
 * export drop every component whose chain reaches the item, while the canvas (which falls back across modes)
 * draws it. Fill them from the plan's first mode, the default theme, never overwriting a value the file has.
 */
function fillUnplannedModes(store, plan, collByName, findItem, modeIdOf, stats) {
    for (const wanted of plan.items) {
        const coll = collByName.get(wanted.collection);
        if (!coll) continue;
        const planModes = Object.keys(wanted.values);
        if (!planModes.length) continue;
        const item = findItem(coll.id, wanted.name);
        if (!item || item.type !== wanted.type) continue;
        const first = item.values[modeIdOf(coll, planModes[0])];
        if (first === undefined || typeof first !== 'object') continue;
        const planned = new Set(planModes.map(mode => modeIdOf(coll, mode)));
        for (const m of coll.modes) {
            if (planned.has(m.id) || item.values[m.id] !== undefined) continue;
            item.values[m.id] = { ...first };
            stats.aliases++;
        }
    }
}
