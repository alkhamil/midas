// Panel model (stage 5): what the Behavior tab shows and how its edits are written. Pure: nothing here draws or touches the
// document. The renderer reads these models; every edit goes back through the binding model and the instance props store.
import { TEMPLATES, variableProps } from './registry.js';
import { autoMatchCollection, createBinding, setVariableBinding } from './binding.js';
import { iconNeedsOf } from './icon-slot.js';
import { carryPlacementIcons, iconDefOn, iconDefsOf, slotsOfValue } from './anatomy.js';
import { iconNameOf, slotListOf } from './slot-list.js';
import { isPropVisible, resolveProps, setInstanceProp } from './instance-props.js';
import { bindSizePatch } from './template-master.js';
import { BEHAVIOR_DATA_VERSION } from './data.js';
import { THEME_COLLECTION } from './tokens.js';

/** @typedef {import('../templates/schema.js').TemplateSchema} TemplateSchema */

/** @param {any} binding */
const isBound = binding => !!binding && 'templateId' in binding;
/** The template a master is bound to, with its binding; null when the master is not bound (or names an unknown template). */
/** @param {any} master */
const boundTemplate = master => {
    const binding = master?.behavior;
    if (!isBound(binding)) return null;
    const template = TEMPLATES.get(binding.templateId);
    return template ? { binding, template } : null;
};
/** @param {import('./binding.js').Collection[]} list */
const options = list => list.map(c => ({ id: c.id, name: c.name }));

/**
 * A prop is icon-related when it is an icon component, is shown only under a condition, or is the condition of another prop.
 * Those are the icon choices the master never holds (the instance does).
 * @param {TemplateSchema} template
 * @param {string} name
 */
function isIconRelated(template, name) {
    const def = template.props[name];
    if (def.source !== 'literal') return false;
    if (def.type === 'iconComponent' || def.visibleIf) return true;
    // A prop that switches or places an icon slot: its show switch, its placement, its component.
    return iconDefsOf(template).some(d => [typeof d.show === 'string' ? d.show : d.show?.prop, d.placement, d.component].includes(name));
}

/**
 * Why a prop that needs collections cannot be used: the collections its schema `requires` names that are not bound
 * on the master. Empty when nothing is missing.
 * @param {TemplateSchema} template
 * @param {{ variables: Record<string, string | null> }} binding the master's binding
 * @param {string} name the literal prop
 */
function missingRequires(template, binding, name) {
    const requires = template.props[name]?.requires;
    if (!Array.isArray(requires)) return '';
    const missing = requires.filter(dim => !binding.variables[dim]).map(dim => `"${template.props[dim].collection}"`);
    if (!missing.length) return '';
    const label = name.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/^./, c => c.toUpperCase());
    const what = missing.length > 1 ? `${missing.join(' and ')} collections` : `a ${missing[0]} collection`;
    return `Bind ${what} to the component to use ${label}.`;
}

/**
 * What the master's Behavior tab shows: the template to bind, the collection for each variable prop (prefilled by auto-match),
 * and the contract of the template, read-only.
 * @param {{ behavior?: any }} master
 * @param {import('./binding.js').Collection[]} collections
 */
export function masterPanel(master, collections) {
    const templates = [...TEMPLATES.values()].map(t => ({ id: t.id, name: t.name }));
    const bound = boundTemplate(master);
    if (!bound) return { templateId: null, templates, rows: [], needs: [], contract: null };
    const { binding, template } = bound;
    // The collections the icon slots need, first: the same binding slots as the dimensions, so picking one picks the other.
    const needs = iconNeedsOf(template).map(need => {
        const collectionId = binding.variables[need.dimension] ?? null;
        return {
            ...need,
            label: `Icon ${need.role === 'disabledColour' ? 'disabled colour' : need.role}`,
            collectionId,
            matched: collectionId !== null && collectionId === autoMatchCollection(`${template.name} ${need.collection}`, collections),
            options: options(collections),
        };
    });
    const rows = variableProps(template).map(([prop, def]) => {
        const collectionId = binding.variables[prop] ?? null;
        return {
            prop,
            collection: def.collection,
            collectionId,
            matched: collectionId !== null && collectionId === autoMatchCollection(`${template.name} ${def.collection}`, collections),
            options: options(collections),
        };
    });
    const contractProps = [];
    for (const [name, def] of Object.entries(template.props)) {
        if (def.source === 'literal' && def.derived === undefined && !isIconRelated(template, name)) contractProps.push({ name, type: def.type, default: def.default });
    }
    const contract = {
        props: contractProps,
        persistentStates: Object.keys(template.persistentStates),
        previewStates: Object.keys(template.previewStates),
        events: template.events.map(e => ({ name: e.name, exposeAsTrigger: e.exposeAsTrigger })),
    };
    return { templateId: template.id, templates, rows, needs, contract };
}

/**
 * What an instance's Behavior tab shows: variable props with the modes of their bound collection, literal props with their
 * current value (the schema default when unset). Props hidden by visibleIf are not listed. An icon prop is a swap row: its value is
 * the id of the icon component the slot shows (null for none).
 * @param {{ behavior?: any }} instance
 * @param {{ behavior?: any }} master
 * @param {import('./binding.js').Collection[]} collections
 * @param {Record<string, string | null>} modes the instance's Appearance mode per variable prop (see modes.js)
 */
/**
 * The icon picker rows of one icon prop: one per def slot that names it, labelled by slot ("Icon start") and shown
 * only when the placement puts that slot on. A def with no slot is one "Icon" row.
 */
function iconRowsOf(template, values, name) {
    // An icon prop no icon definition draws (a Breadcrumb's separator icon) is a choice of its own: one row to pick the icon.
    if (!iconDefsOf(template).some(d => d.component === name)) return [{ prop: name, kind: 'icon', slot: false, value: values[name] ?? null, label: template.props[name].label ?? name.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/^./, c => c.toUpperCase()) }];
    const rows = [];
    for (const def of iconDefsOf(template).filter(d => d.component === name)) {
        if (!iconDefOn(def, values)) continue;
        if (def.slot === undefined) {
            rows.push({ prop: name, kind: 'icon', slot: true, value: values[name] ?? null, label: 'Icon' });
            continue;
        }
        if (def.placement !== undefined && !slotsOfValue(template, def.placement, values[def.placement]).includes(def.slot)) continue;
        rows.push({ prop: name, kind: 'icon', slot: true, value: values[name] ?? null, label: iconNameOf(def) });
    }
    return rows;
}

/**
 * The Mode row every instance shows, whatever its template: the theme, the modes (Light | Dark) of the Semantic collection. It is no template prop; the instance
 * writes it as its own mode of that collection, and its layers and nested instances inherit it (modes.js).
 * @param {import('./binding.js').Collection[]} collections
 * @param {string | null} modeId the mode the instance resolves to
 * @returns {{ collectionId: string, value: string | null, options: { id: string, name: string }[] } | null} null when the file has no Semantic collection with two modes
 */
export function themeRow(collections, modeId) {
    const semantic = collections.find(c => c.name === THEME_COLLECTION);
    if (!semantic || (semantic.modes ?? []).length < 2) return null;
    return { collectionId: semantic.id, value: modeId, options: options(semantic.modes) };
}

export function instancePanel(instance, master, collections, modes) {
    const bound = boundTemplate(master);
    if (!bound) return { templateId: null, rows: [] };
    const { binding, template } = bound;
    const values = resolveProps(template, instance?.behavior?.props ?? {});
    // The slots of the template, one list for this panel and the component's slot properties: a toggle that adds a part stays a Prop, the part is the slot.
    const slots = slotListOf(template, values);
    const slotEntryOf = name => slots.find(e => (e.kind === 'text' || e.kind === 'icon' || e.kind === 'image') && e.prop === name);
    const rows = [];
    for (const [name, def] of Object.entries(template.props)) {
        // A derived prop is read from the others, so there is nothing to set.
        if (def.derived !== undefined) continue;
        if (def.source === 'variable') {
            const collection = collections.find(c => c.id === binding.variables[name]);
            rows.push({
                prop: name,
                kind: 'variable',
                control: def.control,
                label: def.collection,
                value: modes[name] ?? null,
                options: collection ? options(collection.modes ?? []) : [],
                disabled: !collection,
                hint: collection ? '' : `Bind a "${def.collection}" collection to the component to pick a mode.`,
            });
            continue;
        }
        if (!isPropVisible(template, name, values)) continue;
        if (def.type === 'iconComponent') {
            for (const row of iconRowsOf(template, values, name)) rows.push(row);
            continue;
        }
        // A picture is chosen from the file's uploads (an asset id), or removed.
        if (def.type === 'image') {
            const imageSlot = slots.find(e => e.kind === 'image' && e.prop === name);
            rows.push({ prop: name, kind: 'image', slot: imageSlot !== undefined, value: values[name] ?? null, label: imageSlot?.name ?? def.label ?? 'Image' });
            continue;
        }
        // A prop that needs collections is disabled while one of them is unbound on the master, naming the
        // missing collections: no silent skip.
        const hint = missingRequires(template, binding, name);
        rows.push({
            prop: name,
            kind: 'literal',
            slot: slotEntryOf(name)?.kind === 'text',
            ...(slotEntryOf(name)?.kind === 'text' ? { label: slotEntryOf(name).name } : {}),
            type: def.type,
            value: values[name],
            options: def.type === 'enum' ? def.options.map(o => ({ id: o, name: def.labels?.[o] ?? o })) : [],
            ...(def.type === 'enum' && def.control ? { control: def.control } : {}),
            disabled: hint !== '',
            hint,
        });
    }
    return { templateId: template.id, rows, slots };
}

/**
 * The master's binding after choosing a template (auto-matched collections). Choosing none removes the binding.
 * @param {string | null} templateId
 * @param {import('./binding.js').Collection[]} collections
 */
export function setMasterTemplate(templateId, collections) {
    if (templateId === null) return undefined;
    const template = TEMPLATES.get(templateId);
    if (!template) throw new Error(`No template "${templateId}"`);
    return createBinding(template, collections);
}

/**
 * The master's binding after choosing (or clearing, with null) the collection of one variable prop.
 * @param {{ behavior?: any }} master
 * @param {import('./binding.js').Collection[]} collections
 * @param {string} prop
 * @param {string | null} collectionId
 */
function setMasterCollection(master, collections, prop, collectionId) {
    const bound = boundTemplate(master);
    if (!bound) throw new Error('The component is not bound to a template');
    return setVariableBinding(bound.binding, bound.template, prop, collectionId, collections);
}

/**
 * The instance's behavior data after one edit of a literal prop (undefined unsets it). Refused when the prop is a variable prop
 * (its mode is an Appearance mode, written through varModes), hidden, or the value does not fit.
 * @param {{ behavior?: any }} instance
 * @param {{ behavior?: any }} master
 * @param {import('./binding.js').Collection[]} collections
 * @param {string} prop
 * @param {string | boolean | null | undefined} value
 */
export function setInstanceValue(instance, master, prop, value) {
    const bound = boundTemplate(master);
    if (!bound) throw new Error('The component is not bound to a template');
    const { template } = bound;
    if (!template.props[prop]) throw new Error(`Unknown prop "${prop}" on ${template.id}`);
    const prev = resolveProps(template, instance?.behavior?.props ?? {});
    let props = setInstanceProp(template, instance?.behavior?.props ?? {}, prop, value);
    const def = template.props[prop];
    // Mutually exclusive booleans (see exclusiveWith): turning one on turns the other off in the same write, so one undo step covers it.
    if (def.type === 'boolean' && value === true && typeof def.exclusiveWith === 'string' && def.exclusiveWith) props = setInstanceProp(template, props, def.exclusiveWith, false);
    // Turning a toggle on fills its empty text (see fillEmpty): only when empty, never overwritten, and never removed when turned off.
    if (def.type === 'boolean' && value === true && def.fillEmpty && template.props[def.fillEmpty.prop]?.source === 'literal' && (prev[def.fillEmpty.prop] ?? '') === '') props = setInstanceProp(template, props, def.fillEmpty.prop, def.fillEmpty.text);
    if (def.type === 'enum' && def.slots) {
        // One placement change carries the live icon across slots in the same write, so one undo step covers it.
        for (const [name, carried] of Object.entries(carryPlacementIcons(template, prop, prev, value))) props = setInstanceProp(template, props, name, carried);
    }
    return { version: BEHAVIOR_DATA_VERSION, props };
}

/**
 * Whether turning a literal boolean prop on clears the hover, active or focus panel preview: the look it draws
 * replaces those states, so the preview cannot stack on it. Declared per prop (see clearsPreview), never by name.
 */
export function clearsPreview(template, prop) {
    return template.props[prop]?.source === 'literal' && template.props[prop]?.type === 'boolean' && template.props[prop]?.clearsPreview === true;
}

/**
 * The instance value data after clearing some props through the store: undefined when nothing is left.
 * @param {import('../templates/schema.js').TemplateSchema | null} template
 * @param {Record<string, any>} props
 * @param {string[]} names
 */
function afterClearing(template, props, names) {
    // Without a template the props cannot be checked against one: only a file the load check already rejects gets here, so they go.
    let next = props;
    for (const name of names) next = template ? setInstanceProp(template, next, name, undefined) : {};
    return Object.keys(next).length ? { version: BEHAVIOR_DATA_VERSION, props: next } : undefined;
}

/**
 * Plans a master changing its template. The instances clear their values through the store, using the old template. Choosing
 * the template the master already has plans nothing. `binding` is undefined when the master becomes unbound. `size` is the
 * template's fixed width (see bindSizePatch): written once at bind time, never on a rebind.
 * @param {{ behavior?: any }} master
 * @param {{ behavior?: any }[]} instances every instance of the master, on every page
 * @param {string | null} templateId
 * @param {import('./binding.js').Collection[]} collections
 */
export function planTemplateChange(master, instances, templateId, collections) {
    const current = boundTemplate(master);
    if ((current?.template.id ?? null) === templateId) return { changed: false, binding: undefined, updates: [] };
    const binding = setMasterTemplate(templateId, collections);
    const size = templateId === null ? null : bindSizePatch(TEMPLATES.get(templateId), current?.template.id ?? null);
    const updates = [];
    for (const inst of instances) {
        if (!inst.behavior?.props) continue;
        updates.push({ node: inst, behavior: afterClearing(current?.template ?? null, inst.behavior.props, Object.keys(inst.behavior.props)) });
    }
    return { changed: true, binding, size, updates };
}

/**
 * Plans one variable prop of a master getting another collection (or none). Instances hold no variable values (their modes are
 * Appearance modes), so only the binding changes.
 * @param {{ behavior?: any }} master
 * @param {string} prop
 * @param {string | null} collectionId
 * @param {import('./binding.js').Collection[]} collections
 */
export function planCollectionChange(master, prop, collectionId, collections) {
    const binding = setMasterCollection(master, collections, prop, collectionId);
    return { changed: true, binding, updates: [] };
}

/**
 * Writes a plan onto the master and the instances it names. The only place a plan is written, so the editor and tests share it
 * (the bind-time size goes onto the master with the binding, in the same step).
 * @param {{ behavior?: any }} master
 * @param {{ changed: boolean, binding: any, size: { w: number, layoutSizingH: string } | null, updates: { node: any, behavior: any }[] }} plan
 */
export function applyPlan(master, plan) {
    if (!plan.changed) return;
    if (plan.binding === undefined) delete master.behavior;
    else master.behavior = plan.binding;
    if (plan.size) Object.assign(master, plan.size);
    for (const u of plan.updates) {
        if (u.behavior === undefined) delete u.node.behavior;
        else u.node.behavior = u.behavior;
    }
}

/**
 * Forgets a deleted collection in the behavior data of the given masters: each binding to it is unbound, and each node binding
 * to one of its variables is cleared, so no layer keeps pointing at a variable that no longer exists. Instance literal values
 * are not touched. Mutates the nodes given (they are the document's nodes).
 * @param {any[]} nodes
 * @param {string} collectionId
 */
export function forgetCollection(nodes, collectionId, items = []) {
    const gone = new Set(items.filter(i => i.collectionId === collectionId).map(i => i.id));
    for (const n of nodes) {
        const b = n.behavior;
        if (b && 'templateId' in b) for (const prop of Object.keys(b.variables)) if (b.variables[prop] === collectionId) b.variables[prop] = null;
        if (n.vars) {
            for (const key of Object.keys(n.vars)) if (gone.has(n.vars[key])) delete n.vars[key];
            if (!Object.keys(n.vars).length) delete n.vars;
        }
    }
}

/**
 * After the collections of the file changed (a library update removed some): every binding to a collection that is gone is
 * unbound. Mutates the nodes given (they are the document's nodes, on every page).
 * @param {any[]} nodes
 * @param {import('./binding.js').Collection[]} collections
 */
export function pruneBehaviorData(nodes, collections) {
    const known = new Set(collections.map(c => c.id));
    const gone = new Set();
    for (const n of nodes) {
        const b = n.behavior;
        if (b && 'templateId' in b) for (const id of Object.values(b.variables)) if (id !== null && !known.has(id)) gone.add(id);
    }
    for (const id of gone) forgetCollection(nodes, id);
}
