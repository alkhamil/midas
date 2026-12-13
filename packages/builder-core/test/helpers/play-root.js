// The Play root element of one instance of a registered template, built over the engine tests' model (box-template.js): its attributes are what the player reads.
import { toDomTree } from '../../src/prototype/dom-tree.js';
import { modelFor, instanceFor } from './box-template.js';

/** @returns {{ root: any }} the DOM tree root Play draws for an instance made with `props` */
export function playRootOf(template, props) {
    const model = modelFor(template);
    const [root, ...copies] = instanceFor(model, props);
    const inst = { ...root, id: 'inst', x: 0, y: 0, w: 400, h: 120 };
    const kids = copies.map(n => (n.parentId === root.id ? { ...n, parentId: 'inst' } : n));
    return toDomTree({ pages: [{ id: 'p', name: 'Screens', nodes: [model.frame, ...model.created, inst, ...kids] }], variables: model.variables }, 'inst');
}
