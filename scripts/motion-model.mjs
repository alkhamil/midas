// The P0 Motion collections for the fixtures: the values of the base mapping (ant-map.json `Motion`), one mode each, so a fixture
// that binds a template to the document's variables has the :root motion variables the export and Play read.
import { ANT_MAP, motionPlan } from '../packages/builder-core/src/base-tokens/importer.js';

/** The Motion Duration and Motion Easing collections and their items, with the ids the fixtures use (`mo-` prefix). */
export function motionModel() {
    const plan = motionPlan(ANT_MAP);
    const collections = plan.collections.map((c, i) => ({ id: `mo-c${i}`, name: c.name, modes: [{ id: 'base', name: 'Base' }] }));
    const items = plan.items.map(item => ({
        id: `mo-${item.name}`,
        name: item.name,
        type: item.type,
        collectionId: collections.find(c => c.name === item.collection).id,
        values: { base: item.values.Base.literal },
    }));
    return { collections, items };
}
