// Behavior tab (stage 5). Draws the panel from the models in @midas/builder-core (masterPanel, instancePanel): the rows come from
// the template schema, the bindings and the instance store. Holds no component-specific logic. Edits are read back by the
// caller from the data-bp attributes written here. Markup uses the Design panel's classes (section-heading, cmp-props,
// cmp-prop2, cmp-ctl, cmp-input, vsw, empty-state, small-label, badge), so both tabs look the same.

/** The preview-only states the instance can be shown in, as [state, label]. Preview only; it never changes the document.
 * Disabled is a persistent state (a prop), so it is not listed here: it is shown on the canvas and wins over these. */
export const PREVIEW_STATES = [['default', 'Default'], ['hover', 'Hover'], ['active', 'Active'], ['focus', 'Focus']];

/** The label of a state the preview shows: a preview-only state from PREVIEW_STATES, or a persistent one (disabled) by its name. */
const labelOfState = state => PREVIEW_STATES.find(([id]) => id === state)?.[1] ?? state.replace(/^./, c => c.toUpperCase());

/**
 * Markup for a master, an instance, or a node that has no behavior. `esc` escapes text for HTML.
 * `findings` are the diagnostics of the node, or null while pages are still loading. `preview` (instance) is the resolved
 * preview with the tokens its state overrides. `code` (bound master) is the generator's problems, if any.
 */
export function behaviorPanelHtml({ kind, panel, esc, findings = [], preview, code, autoFix = null, expanded = false, templates = [], custom }) {
    if (kind === 'none') return empty('Select a component or one of its instances to set its behavior.');
    if (kind === 'frame') return frameHtml(templates, esc, custom);
    if (kind === 'master') return masterHtml(panel, esc, findings, code, autoFix, expanded, custom);
    return instanceHtml(panel, esc, findings, preview, expanded);
}

/** A Design section: the section header (with an optional right-aligned heading action), then rows in the Design grid. */
function section(title, rows, esc, head = '') {
    return `<section class="inspector-section"><div class="section-heading"><span>${esc(title)}</span>${head}</div><div class="cmp-props">${rows}</div></section>`;
}

/** A section with rows, or nothing when there are none. */
function block(title, rows, esc) {
    return rows ? section(title, rows, esc) : '';
}

/** A label beside its control, as the Design panel's instance props. `title` is the full name when the label is shortened. */
function row(label, control, esc, title = label) {
    return `<div class="cmp-prop2"><span title="${esc(title)}">${esc(label)}</span><div class="cmp-ctl">${control}</div></div>`;
}

/** A prop name as a label: `hasIcon` -> `Has icon`. */
const labelOf = name => name.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/^./, c => c.toUpperCase());

/** The Design panel's empty state. `html` is already escaped where it holds a name. */
function empty(html) {
    return `<div class="empty-state">${html}</div>`;
}

/** A small line under a row. */
function note(text, esc) {
    return `<div class="small-label">${esc(text)}</div>`;
}

/**
 * The Custom template box: the schema as JSON in a textarea and Apply. `custom` is the last attempt (its text, and the problems Apply found, one row
 * each); without it there is no box.
 */
function customHtml(custom, esc) {
    if (!custom) return '';
    const box = `<textarea class="cmp-input" data-bp="custom-schema" rows="10" spellcheck="false" aria-label="Custom template schema">${esc(custom.text)}</textarea>`;
    const apply = `<button class="wide-button full-width" data-bp-action="custom-apply">Apply</button>`;
    return section('Custom template', row('Schema', box, esc) + apply + custom.problems.map(p => note(p, esc)).join(''), esc);
}

/** A plain frame: its Template dropdown. Choosing a template builds its parts on the frame; nothing it has is removed. */
function frameHtml(templates, esc, custom) {
    const templateRow = row('Template', `<select data-bp="frame-template" aria-label="Template">
        <option value="">None</option>${templates.map(t => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('')}
    </select>`, esc);
    return section('Template and binding', templateRow + note('Choosing a template builds its parts on this frame. Layers it already has are kept.', esc), esc) + customHtml(custom, esc);
}
/** How a collection was chosen, as a dot with its name in the title: the control keeps the row's width for the choice. */
const matchDot = r => r.collectionId === null ? '' : `<span class="match-dot${r.matched ? '' : ' manual'}" role="img" aria-label="${r.matched ? 'Auto-matched' : 'Picked manually'}" title="${r.matched ? 'Auto-matched' : 'Picked manually'}"></span>`;
function masterHtml(panel, esc, findings, code, autoFix = null, expanded = false, custom) {
    const templateRow = row('Template', `<select data-bp="template" aria-label="Template">
        <option value="">None</option>${panel.templates.map(t => `<option value="${esc(t.id)}" ${t.id === panel.templateId ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}
    </select>`, esc);
    if (!panel.templateId) return section('Template and binding', templateRow + empty('Choose a template to bind this component.'), esc) + customHtml(custom, esc);
    // The collections the icon slots need, first: the same binding slots as the dimensions, so picking one picks the other.
    const needs = (panel.needs ?? []).map(r => {
        const control = `<select data-bp="collection" data-bp-prop="${esc(r.dimension)}" aria-label="${esc(r.dimension)} collection">
            <option value="">None</option>${r.options.map(o => `<option value="${esc(o.id)}" ${o.id === r.collectionId ? 'selected' : ''}` + `>${esc(o.name)}</option>`).join('')}
        </select>${matchDot(r)}`;
        const unmatched = r.collectionId === null ? empty(`No "${r.collection}" collection matched. Pick one.`) : '';
        return row(r.label, control, esc, r.dimension) + unmatched;
    }).join('');
    const collections = panel.rows.map(r => {
        const control = `<select data-bp="collection" data-bp-prop="${esc(r.prop)}" aria-label="${esc(r.prop)} collection">
            <option value="">None</option>${r.options.map(o => `<option value="${esc(o.id)}" ${o.id === r.collectionId ? 'selected' : ''}>${esc(o.name)}</option>`).join('')}
        </select>${matchDot(r)}`;
        const unmatched = r.collectionId === null ? empty(`No "${esc(r.collection)}" collection matched. Pick one.`) : '';
        return row(r.collection, control, esc, r.prop) + unmatched;
    }).join('');
    const contract = [
        ...panel.contract.props.map(p => row(labelOf(p.name), `<span class="small-label">${esc(p.type)} · default ${esc(String(p.default))}</span>`, esc, p.name)),
        row('Persistent states', `<span class="small-label">${panel.contract.persistentStates.map(s => esc(s)).join(', ') || 'None'}</span>`, esc),
        row('Preview states', `<span class="small-label">${panel.contract.previewStates.map(s => esc(s)).join(', ') || 'None'}</span>`, esc),
        row('Events', `<span class="small-label">${panel.contract.events.map(e => esc(e.name) + (e.exposeAsTrigger ? ' (trigger)' : '')).join(', ')}</span>`, esc),
    ].join('');
    const generate = `<button class="wide-button full-width" data-bp-action="generate" ${code?.problems.length ? 'disabled' : ''}>Generate code</button>`;
    return section('Template and binding', templateRow, esc)
        + block('Collections', needs + collections + bindTokensRow(findings, esc), esc)
        + section('Contract (read-only)', contract, esc)
        + section('Code', generate, esc)
        + diagnosticsSection(findings, code?.problems ?? [], esc, null, autoFix, expanded)
        + (panel.templateId.startsWith('custom-') ? customHtml(custom, esc) : '');
}

/** An addable slot: its header row (the count and Plus) and one row per instance it holds, each with a Remove. */
function addableRows(e, esc) {
    const items = e.items ?? [];
    const column = e.columns ? `<button class="ui-icon-button small" data-bp-action="column-add" data-bp-slot="${esc(e.id)}" title="Add column" aria-label="Add column">Col</button>` : '';
    const head = row(e.name, `<div class="cmp-ctl"><span class="small-label">${items.length}</span>${column}<button class="ui-icon-button small" data-bp-action="slot-add" data-bp-slot="${esc(e.id)}" title="Add ${esc(e.name)}" aria-label="Add ${esc(e.name)}">+</button></div>`, esc, e.id);
    // Each row edits its instance's label in place (the item's own prop, its node named by data-bp-node), then removes it.
    const rows = items.map(item => row(item.name, `${item.prop ? `<input class="cmp-input" type="text" data-bp="value" data-bp-kind="literal" data-bp-type="string" data-bp-prop="${esc(item.prop)}" data-bp-node="${esc(item.id)}" value="${esc(item.text)}" aria-label="Text of ${esc(item.name)}">` : ''}${items.length > (e.min ?? 0) ? `<button class="ui-icon-button small" data-bp-action="slot-remove" data-bp-slot="${esc(e.id)}" data-bp-node="${esc(item.id)}" title="Remove ${esc(item.name)}" aria-label="Remove ${esc(item.name)}">−</button>` : ''}`, esc, item.id)).join('');
    return head + rows;
}

function instanceHtml(panel, esc, findings, preview, expanded = false) {
    if (!panel.templateId) {
        // A component with no template has no props to set, but its content slots can still break their own rules: those findings show.
        const notice = empty('This component has no template. Bind the main component first.');
        return findings?.length ? notice + diagnosticsSection(findings, [], esc, null, null, expanded) : notice;
    }
    const modeRowOf = r => {
        const name = esc(r.prop);
        // A mode that asks for a segmented control (the Tabs' Type): one button per mode, the same primitive as a literal segmented enum.
        const control = r.control === 'segmented'
            ? `<div class="ly-seg${r.options.length === 3 ? ' n3' : ''}" role="group" aria-label="${name}">${r.options.map(o => `<button type="button" class="${o.id === r.value ? 'on' : ''}" data-bp-action="mode-segment" data-bp-prop="${name}" data-bp-value="${esc(o.id)}" aria-pressed="${o.id === r.value}"${r.disabled ? ' disabled' : ''}>${esc(o.name)}</button>`).join('')}</div>`
            : `<select data-bp="value" data-bp-kind="variable" data-bp-prop="${name}" aria-label="${name}" ${r.disabled ? 'disabled' : ''}>
                ${r.options.map(o => `<option value="${esc(o.id)}" ${o.id === r.value ? 'selected' : ''}>${esc(o.name)}</option>`).join('')}
            </select>`;
        return row(r.label, control, esc, r.prop) + (r.hint ? note(r.hint, esc) : '');
    };
    // A mode that is a segmented control (the Tabs' Type) is a prop, at the top of Props; the other modes are the Collections.
    const modeRows = panel.rows.filter(r => r.kind === 'variable');
    const variable = modeRows.filter(r => r.control !== 'segmented').map(modeRowOf).join('');
    const segmentedModes = modeRows.filter(r => r.control === 'segmented').map(modeRowOf).join('');
    const literal = panel.rows.filter(r => r.kind === 'literal' || r.kind === 'icon' || r.kind === 'image');
    // A toggle that adds a part is a Prop; the part is a slot. The Slots block is the template's slot list, in its order, the one the component's slot properties show.
    const rowFor = e => literal.find(r => r.prop === e.prop && (e.kind === 'text' || e.kind === 'image' || r.kind === 'icon' && r.label === e.name));
    const slotRow = e => e.kind === 'icon' || e.kind === 'text' || e.kind === 'image' ? (rowFor(e) ? literalRow(rowFor(e), esc) : '')
        : e.kind === 'instance' && e.addable ? addableRows(e, esc)
        : e.kind === 'instance' ? row(e.name, `<button class="cmp-input" data-bp-action="slot-fill" data-bp-slot="${esc(e.id)}" aria-label="${esc(e.name)}">Insert instance</button>`, esc, e.id)
        : row(e.name, '<span class="small-label">Edit in the Design tab</span>', esc, e.id);
    const props = segmentedModes + literal.filter(r => !r.slot).map(r => literalRow(r, esc)).join('');
    const slots = (panel.slots ?? []).map(slotRow).join('');
    const state = preview ? `<select data-bp="preview" aria-label="Preview state">${PREVIEW_STATES.filter(([id]) => id === 'default' || (preview.available ?? PREVIEW_STATES.map(([s]) => s)).includes(id)).map(([id, label]) => `<option value="${id}" ${id === preview.state ? 'selected' : ''}>${label}</option>`).join('')}</select>` : '';
    const theme = panel.theme ? row('Mode', `<select data-bp="theme" data-bp-collection="${esc(panel.theme.collectionId)}" aria-label="Mode">${panel.theme.options.map(o => `<option value="${esc(o.id)}" ${o.id === panel.theme.value ? 'selected' : ''}>${esc(o.name)}</option>`).join('')}</select>`, esc, 'theme') : '';
    return block('Collections', theme + variable, esc)
        + block('Props', props, esc)
        + block('Slots', slots, esc)
        + (preview ? section('Preview', row('State', state, esc) + (preview.state === 'default' ? '' : `<div class="badge">Previewing: ${esc(labelOfState(preview.state))}</div>`), esc) : '')
        + diagnosticsSection(findings, [], esc, preview, null, expanded);
}

/**
 * The Diagnostics section: the node's findings, the generator's reasons (master), and the missing state tokens of the
 * previewed state (instance). Null findings means pages are still loading; nothing is reported then.
 */
/** At most this many findings list before the View-all button takes over. */
export const DIAGNOSTICS_LIMIT = 5;
/** Errors list before warnings; notes last. Stable within a severity (document order). */
const severityRank = f => f.severity === 'error' ? 0 : f.severity === 'warning' ? 1 : 2;
/** The Auto Fix button: shown only while at least one fixable diagnostic exists. It lives in the
 * Diagnostics title row, right-aligned by the heading flex layout. */
function autoFixHead(autoFix, esc) {
    if (!autoFix || !autoFix.fixable) return '';
    return `<button class="wide-button" data-bp-action="auto-fix">Auto Fix (${esc(String(autoFix.count))})</button>`;
}

function diagnosticsSection(findings, problems, esc, preview = null, autoFix = null, expanded = false) {
    if (findings === null) return section('Diagnostics', empty('Diagnostics appear when all pages are loaded.'), esc);
    const all = [...findings, ...codeFindings(problems), ...(preview ? stateFindings(preview.unresolved, preview.stateTokens) : [])]
        .sort((a, b) => severityRank(a) - severityRank(b));
    const head = autoFixHead(autoFix, esc);
    if (!all.length) return section('Diagnostics', empty('No issues'), esc, head);
    const shown = expanded ? all : all.slice(0, DIAGNOSTICS_LIMIT);
    let rows = findingRows(shown, esc);
    if (all.length > DIAGNOSTICS_LIMIT) {
        rows += expanded
            ? `<button class="wide-button full-width" data-bp-action="diagnostics-less">Show less</button>`
            : `<button class="wide-button full-width" data-bp-action="diagnostics-all">View all (${all.length})</button>`;
    }
    return section('Diagnostics', rows, esc, head);
}

/** The Bind tokens action: enabled while a master layer has a mapped property that is not bound to its token (unbound-token). */
function bindTokensRow(findings, esc) {
    const unbound = (findings ?? []).filter(f => f.code === 'unbound-token').length;
    const label = unbound ? `Bind tokens (${unbound} unbound)` : 'Bind tokens (all bound)';
    return `<button class="wide-button full-width" data-bp-action="bind-tokens" ${unbound ? '' : 'disabled'}>${esc(label)}</button>`;
}

/** A row for a literal prop. Only the types the schema knows get a control; anything else gets none (no stubs).
 * A prop whose collections are missing on the master is disabled, with the message naming them. */
function literalRow(r, esc) {
    const name = esc(r.prop), label = r.label ?? labelOf(r.prop);
    const hint = r.hint ? `<div class="small-label">${esc(r.hint)}</div>` : '';
    if (r.kind === 'icon')
        return row(label, `<button class="cmp-input" data-bp-action="icon" data-bp-prop="${name}" data-bp-value="${esc(r.value ?? '')}" aria-label="${name}">${r.name ? esc(r.name) : 'Choose icon'}</button>`, esc, r.prop);
    // A picture: choose an image file (it becomes an asset of the file) or remove the chosen one.
    if (r.kind === 'image')
        return row(label, `${r.value ? `<img class="cmp-thumb" data-img-asset="${esc(r.value)}" alt="">` : ''}<button class="cmp-input" data-bp-action="image-pick" data-bp-prop="${name}" aria-label="${name}">${r.value ? 'Replace' : 'Choose'}</button>${r.value ? `<button class="cmp-input" data-bp-action="image-clear" data-bp-prop="${name}" aria-label="Remove ${name}">Remove</button>` : ''}`, esc, r.prop);
    if (r.type === 'boolean')
        return row(label, `<label class="vsw"><input type="checkbox" role="switch" data-bp="value" data-bp-kind="literal" data-bp-type="boolean" data-bp-prop="${name}" aria-label="${name}" ${r.value ? 'checked' : ''}${r.disabled ? ' disabled' : ''}></label><span class="vsw-spacer"></span>`, esc, r.prop) + hint;
    // An enum that asks for a segmented control (the Input's Text|Icon): the Design panel's own segmented primitive, one button per option.
    if (r.type === 'enum' && r.control === 'segmented')
        return row(label, `<div class="ly-seg${r.options.length === 3 ? ' n3' : ''}" role="group" aria-label="${name}">${r.options.map(o => `<button type="button" class="${o.id === r.value ? 'on' : ''}" data-bp-action="segment" data-bp-prop="${name}" data-bp-value="${esc(o.id)}" aria-pressed="${o.id === r.value}"${r.disabled ? ' disabled' : ''}>${esc(labelOf(o.name))}</button>`).join('')}</div>`, esc, r.prop) + hint;
    if (r.type === 'enum')
        return row(label, `<select data-bp="value" data-bp-kind="literal" data-bp-type="enum" data-bp-prop="${name}" aria-label="${name}"${r.disabled ? ' disabled' : ''}>
                ${r.options.map(o => `<option value="${esc(o.id)}" ${o.id === r.value ? 'selected' : ''}>${esc(o.name)}</option>`).join('')}
            </select>`, esc, r.prop) + hint;
    if (r.type === 'number')
        return row(label, `<input class="cmp-input" type="number" min="0" step="1" data-bp="value" data-bp-kind="literal" data-bp-type="number" data-bp-prop="${name}" value="${r.value ?? ''}" aria-label="${name}"${r.disabled ? ' disabled' : ''}>`, esc, r.prop) + hint;
    if (r.type === 'string')
        return row(label, `<input class="cmp-input" type="text" data-bp="value" data-bp-kind="literal" data-bp-type="string" data-bp-prop="${name}" value="${esc(r.value)}"${r.disabled ? ' disabled' : ''}>`, esc, r.prop) + hint;
    return '';
}

/** One row per finding: its severity badge, then its one-line message (the only part that may wrap). */
export function findingRows(findings, esc) {
    return findings.map(f => `<div class="cmp-prop2"><span><span class="badge">${f.severity === 'error' ? 'Error' : f.severity === 'info' ? 'Note' : 'Warning'}</span></span><div class="cmp-ctl"><span class="small-label">${esc(f.message)}</span></div></div>`).join('');
}

/** The generator's reasons as error findings, one per refused token, naming the modes it was refused in. */
/* Width tokens resolve through variables the designer owns: when one is unbound the fix is always Generate base, then Auto Fix, so the finding says so instead of the raw reason. */
const WIDTH_TOKENS = new Set(['border-width', 'outline-width']);
export function codeFindings(problems) {
    return problems.map(p => {
        if (WIDTH_TOKENS.has(p.token) && (p.reason === 'no-variable' || p.reason === 'dimension-unbound')) return { severity: 'error', message: `Code: ${p.token} not bound: run Generate base, then Auto Fix.` };
        const label = p.token ?? p.slot ?? p.event ?? p.dimension ?? 'component';
        const at = [p.variant && `variant ${p.variant}`, p.size && `size ${p.size}`].filter(Boolean).join(', ');
        return { severity: 'error', message: `Code: ${label}${at ? ` in ${at}` : ''} (${p.reason}).` };
    });
}

/** The state tokens of the previewed state that do not resolve, as error findings. Other unresolved tokens are reported elsewhere. */
export function stateFindings(unresolved, stateTokens) {
    return unresolved.filter(u => stateTokens.includes(u.token)).map(u => ({ severity: 'error', message: `Preview: token "${u.token}" is missing (${u.reason}).` }));
}

/** The files a generated component downloads as, in order. Nothing when the generator refused. */
export function codeDownloads(result) {
    return result.files ? Object.entries(result.files).map(([name, text]) => ({ name, text })) : [];
}

