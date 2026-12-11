// Builds the parity fixture: scripts/fixtures/parity-fixture.midas. Run `node scripts/make-parity-fixture.js`.
// Every frame is named Parity/<Component>/<State>, has a fixed id, a white fill (#FFFFFF, docs/parity.md §4.2) and holds one instance
// of the component and nothing else (§4.4). The parity tests lock to these ids: a frame that is not there fails as frame-missing.
// The master and the instances are built by the part generator (scripts/generated-part.mjs), with the Button variables of button-model.mjs.
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { BUTTON } from '../packages/builder-core/src/templates/button.js';
import { buttonModel } from './button-model.mjs';
import { generatedInstance, generatedMaster } from './generated-part.mjs';

const here = dirname(fileURLToPath(import.meta.url));
export const PARITY_FIXTURE_PATH = resolve(here, 'fixtures/parity-fixture.midas');
export const WHITE = [{ type: 'solid', color: '#ffffff', opacity: 1, visible: true }];

/** The Button states the parity tests measure: the frame name, its fixed id, and the props the state sets. */
export const PARITY_BUTTON_STATES = [
    { state: 'Default', id: 'parity-button-default', props: { label: 'Button', loading: false, disabled: false } },
    { state: 'Loading', id: 'parity-button-loading', props: { label: 'Button', loading: true, disabled: false } },
    { state: 'Disabled', id: 'parity-button-disabled', props: { label: 'Button', loading: false, disabled: true } },
];

const frame = (id, name, x, y, w, h, extra = {}) => ({
    id, name, type: 'frame', parentId: null, x, y, w, h, rotation: 0, fills: WHITE, stroke: '#000000', strokeWidth: 0, radius: 0,
    opacity: 1, visible: true, locked: false, clip: true, version: 0, layout: 'horizontal', gap: 0, padding: 0, ...extra,
});

/** The parity document: the Button master on its own, and one white frame per state with the instance in it. */
export function buildParityFixture() {
    const model = buttonModel();
    const variables = { collections: model.collections, items: model.items };
    const master = generatedMaster({
        template: BUTTON,
        frame: frame('parity-button-master', 'Button', 0, -200, 136, 48, { component: true, layoutSizingH: 'hug', layoutSizingV: 'fixed' }),
        binding: model.binding, variables,
    });
    const modes = { [model.ids.variant]: 'solid', [model.ids.color]: 'primary', [model.ids.size]: 'md' };
    const nodes = [...master];
    PARITY_BUTTON_STATES.forEach((s, i) => {
        const x = i * 280;
        nodes.push(frame(s.id, `Parity/Button/${s.state}`, x, 0, 240, 120));
        nodes.push(...generatedInstance({ template: BUTTON, master, props: s.props, id: `${s.id}-button`, varModes: modes, x: 20, y: 36, parentId: s.id, name: 'Button' }));
    });
    return {
        format: 'midas', version: 1, name: 'Parity fixture', pageId: 'page-parity',
        pages: [{ id: 'page-parity', name: 'Parity', nodes }],
        tokens: { colors: [], typography: [] }, assets: {}, variables,
    };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
    mkdirSync(dirname(PARITY_FIXTURE_PATH), { recursive: true });
    writeFileSync(PARITY_FIXTURE_PATH, JSON.stringify(buildParityFixture(), null, 2) + '\n');
    console.log(`Wrote ${PARITY_FIXTURE_PATH}`);
}
