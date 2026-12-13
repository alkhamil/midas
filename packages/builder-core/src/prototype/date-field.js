// The field of a Date Picker or a Time Picker in Play: the text on its trigger is the date the calendar settled on and the time the time panel settled on, joined by a space
// (`data-date-part`, `data-time-part` on the picker's root), and the popup closes when the date or the time is done. Element-like objects only.

/** The element of the picker's trigger that shows the text: the class the root names (`data-date-text`), else its input. */
const textOf = field => (field.hasAttribute('data-date-text') ? field.querySelector(`.${field.getAttribute('data-date-text')}`) : null) ?? field.querySelector('input');

/** Writes the picker's text from its parts. */
export function composeField(field) {
    const el = textOf(field);
    if (!el) return;
    // The text the trigger starts with is its placeholder: kept before the first write, and shown again while the picker holds nothing.
    if (!field.hasAttribute('data-date-placeholder')) field.setAttribute('data-date-placeholder', el.value ?? el.textContent ?? '');
    const text = [field.getAttribute('data-date-part') ?? '', field.getAttribute('data-time-part') ?? ''].filter(Boolean).join(' ') || field.getAttribute('data-date-placeholder');
    if (el.tagName === 'INPUT' || 'value' in el) el.value = text;
    else el.textContent = text;
}

/** Closes the popup of a picker: its root loses the state attribute the popup box names. */
export function closeField(field) {
    const box = field.querySelector('[data-popup]');
    if (box) field.removeAttribute(box.getAttribute('data-popup'));
}
