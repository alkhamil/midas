import { validateTemplateSchema } from './validate-schema.js';
import { BUTTON } from '../templates/button.js';
import { INPUT } from '../templates/input.js';
import { FORM_ITEM } from '../templates/form-item.js';
import { LIST } from '../templates/list.js';
import { ICON_BUTTON } from '../templates/icon-button.js';
import { CHECKBOX } from '../templates/checkbox.js';
import { SWITCH } from '../templates/switch.js';
import { RADIO } from '../templates/radio.js';
import { INPUTNUMBER } from '../templates/inputnumber.js';
import { BADGE } from '../templates/badge.js';
import { TAG } from '../templates/tag.js';
import { DIVIDER } from '../templates/divider.js';
import { AVATAR } from '../templates/avatar.js';
import { TEXT } from '../templates/text.js';
import { TITLE } from '../templates/title.js';
import { PARAGRAPH } from '../templates/paragraph.js';
import { LINK } from '../templates/link.js';
import { ALERT } from '../templates/alert.js';
import { TOAST } from '../templates/toast.js';
import { CARD } from '../templates/card.js';
import { DIALOG } from '../templates/dialog.js';
import { SPIN } from '../templates/spin.js';
import { EMPTY } from '../templates/empty.js';
import { SKELETON } from '../templates/skeleton.js';
import { SEARCH } from '../templates/search.js';
import { STATISTIC } from '../templates/statistic.js';
import { LIST_ITEM } from '../templates/list-item.js';
import { NAV_ITEM } from '../templates/nav-item.js';
import { MENU } from '../templates/menu.js';
import { HEADER } from '../templates/header.js';
import { CONTENT } from '../templates/content.js';
import { FOOTER } from '../templates/footer.js';
import { LAYOUT } from '../templates/layout.js';
import { DROPDOWN_MENU } from '../templates/dropdown-menu.js';
import { TOOLTIP } from '../templates/tooltip.js';
import { POPOVER } from '../templates/popover.js';
import { DRAWER } from '../templates/drawer.js';
import { SEGMENT } from '../templates/segment.js';
import { SEGMENTED } from '../templates/segmented.js';
import { ACCORDION_ITEM } from '../templates/accordion-item.js';
import { ACCORDION } from '../templates/accordion.js';
import { STEP } from '../templates/step.js';
import { STEPPER } from '../templates/stepper.js';
import { PROGRESS } from '../templates/progress.js';
import { TIMELINE_ITEM } from '../templates/timeline-item.js';
import { TIMELINE } from '../templates/timeline.js';
import { TREE_NODE } from '../templates/tree-node.js';
import { TREE } from '../templates/tree.js';
import { RATING_STAR } from '../templates/rating-star.js';
import { RATING } from '../templates/rating.js';
import { SLIDER } from '../templates/slider.js';
import { DAY_CELL } from '../templates/day-cell.js';
import { CALENDAR_ROW } from '../templates/calendar-row.js';
import { CALENDAR } from '../templates/calendar.js';
import { TIME_OPTION } from '../templates/time-option.js';
import { TIME_PANEL } from '../templates/time-panel.js';
import { DATE_PICKER } from '../templates/date-picker.js';
import { TIME_PICKER } from '../templates/time-picker.js';
import { RADIO_GROUP } from '../templates/radio-group.js';
import { PAGINATION } from '../templates/pagination.js';
import { PAGINATION_ITEM } from '../templates/pagination-item.js';
import { SELECT } from '../templates/select.js';
import { SELECT_OPTION } from '../templates/select-option.js';
import { BREADCRUMB } from '../templates/breadcrumb.js';
import { BREADCRUMB_ITEM } from '../templates/breadcrumb-item.js';
import { TAB } from '../templates/tab.js';
import { TABS } from '../templates/tabs.js';
import { TABLE_TOOLBAR } from '../templates/table-toolbar.js';
import { TABLE_CELL } from '../templates/table-cell.js';
import { TABLE_ROW } from '../templates/table-row.js';
import { TABLE } from '../templates/table.js';

/**
 * Validate every template and index it by id. An invalid schema throws: the registry never holds a broken template. A slot's `accepts` may
 * name any template of the registry, whatever the order, itself included. A registry is built the same way from the templates of a document.
 * @param {import('../templates/schema.js').TemplateSchema[]} schemas
 * @returns {Map<string, import('../templates/schema.js').TemplateSchema>}
 */
export function createTemplateRegistry(schemas) {
    const byId = new Map();
    const templateIds = new Set(schemas.map(s => s?.id));
    const schemaById = new Map(schemas.map(s => [s?.id, s]));
    for (const schema of schemas) {
        const problems = validateTemplateSchema(schema, { templateIds, schemas: schemaById });
        if (problems.length) throw new Error(`Invalid template "${schema?.id ?? '?'}": ${problems.join('; ')}`);
        if (byId.has(schema.id)) throw new Error(`Duplicate template id "${schema.id}"`);
        byId.set(schema.id, schema);
    }
    return byId;
}

/** The templates the engine ships. */
export const BUILT_IN_TEMPLATES = createTemplateRegistry([BUTTON, INPUT, FORM_ITEM, LIST, ICON_BUTTON, CHECKBOX, SWITCH, RADIO, INPUTNUMBER, BADGE, TAG, DIVIDER, AVATAR, TEXT, TITLE, PARAGRAPH, LINK, ALERT, TOAST, CARD, DIALOG, SPIN, EMPTY, SEARCH, STATISTIC, LIST_ITEM, RADIO_GROUP, PAGINATION_ITEM, PAGINATION, SELECT_OPTION, SELECT, BREADCRUMB_ITEM, BREADCRUMB, TAB, TABS, TABLE_TOOLBAR, SKELETON, TABLE_CELL, TABLE_ROW, TABLE, NAV_ITEM, MENU, HEADER, CONTENT, FOOTER, LAYOUT, DROPDOWN_MENU, TOOLTIP, POPOVER, DRAWER, SEGMENT, SEGMENTED, ACCORDION_ITEM, ACCORDION, STEP, STEPPER, RATING_STAR, RATING, SLIDER, DAY_CELL, CALENDAR_ROW, CALENDAR, TIME_OPTION, TIME_PANEL, DATE_PICKER, TIME_PICKER, PROGRESS, TIMELINE_ITEM, TIMELINE, TREE_NODE, TREE]);

/**
 * The registry every engine call reads: the built-in templates and the Custom templates of the open document (see custom-templates.js, which fills it).
 * One Map, so a call site never asks which of the two a template is.
 */
export const TEMPLATES = new Map(BUILT_IN_TEMPLATES);

/**
 * Whether two mode lists name the same modes: same count, matched case-insensitively, in any order.
 * Entries may be mode names or `{ name }` mode objects.
 * @param {(string | { name: string })[]} a
 * @param {(string | { name: string })[]} b
 */
export function sameModes(a, b) {
    const keys = list => list.map(m => String(typeof m === 'string' ? m : m?.name ?? '').trim().toLowerCase());
    const ka = keys(a), kb = keys(b);
    return ka.length === kb.length && kb.every(k => ka.includes(k));
}

/**
 * The collection name for a template dimension: always "<Template> <Name>", regardless of creation order:
 * "<Template> <Name>" (e.g. "Input Variant"). Schema data (the template name and the declared collection),
 * never a guess.
 * @param {import('../templates/schema.js').TemplateSchema} template
 * @param {import('../templates/schema.js').VariableProp} def
 */
export function fallbackCollection(template, def) {
    return `${template.name} ${def.collection}`;
}

/**
 * [propName, def] for every variable prop of a template (the dimensions a binding may name).
 * @param {import('../templates/schema.js').TemplateSchema} template
 * @returns {[string, import('../templates/schema.js').VariableProp][]}
 */
export function variableProps(template) {
    /** @type {[string, import('../templates/schema.js').VariableProp][]} */
    const out = [];
    for (const [name, def] of Object.entries(template.props)) if (def.source === 'variable') out.push([name, def]);
    return out;
}

