// Toast (antd message): a floating Alert with no border and a lift shadow, Type and Size as Alert has them, an optional action and a close.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { modelFor, instanceFor } from './helpers/box-template.js';

const toast = TEMPLATES.get('antd-toast');
const model = toast && modelFor(toast);

/** The names of the layers an instance holds under these props (the root is not one of them). */
const layers = props => instanceFor(model, props).slice(1).map(n => n.name);

test('Toast is registered with Type, Size and the Alert props it keeps, and no border', () => {
    assert.ok(toast, 'Toast is in the registry');
    assert.equal(toast.primarySlot, 'label');
    assert.deepEqual(Object.keys(toast.props).sort(), ['action', 'closable', 'closeIcon', 'description', 'descriptionText', 'icon', 'iconShown', 'label', 'showIcon', 'size', 'type']);
    assert.deepEqual(toast.props.type.modes, ['success', 'info', 'warning', 'error']);
    assert.equal(toast.props.closable.default, true);
    assert.equal(toast.display.root.stroke, undefined, 'the box draws no border');
    assert.equal(toast.display.root.shadow, 'shadow');
    assert.deepEqual(toast.slots.map(s => [s.id, s.accepts]), [['actionButton', ['button']]]);
});

test('Toast layers follow its props: the close and the action are there only while their prop is on', () => {
    const on = layers({ closable: true, action: true, description: true });
    assert.ok(on.includes('close') && on.includes('actionBox') && on.includes('description'));
    assert.ok(layers({ closable: false, action: false }).every(n => n !== 'close' && n !== 'actionBox'));
});
