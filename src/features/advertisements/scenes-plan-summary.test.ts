import { describe, expect, it } from 'vitest';

import { scenesPlanSummary } from './scenes-plan-summary';

describe('scenesPlanSummary', () => {
    it('says nothing when there is no plan', () => {
        expect(scenesPlanSummary(null)).toBeNull();
        expect(scenesPlanSummary({ sceneCount: 0, scenes: [] })).toBeNull();
    });

    it('counts the kinds a plan will draw, most common first', () => {
        const line = scenesPlanSummary({
            sceneCount: 9,
            scenes: [
                { components: ['figure'] },
                { components: ['kinetic'] },
                { components: ['figure'] },
                { components: ['kinetic'] },
                { components: ['kinetic'] },
                { components: ['kinetic'] },
                { components: ['kinetic'] },
                { components: ['kinetic'] },
                { components: ['kinetic'] },
            ],
        });
        expect(line).toEqual({ count: 9, kinds: 'kinetic 7 · figure 2' });
    });

    it('says a scene with no drawn component plainly, and counts each scene once', () => {
        const line = scenesPlanSummary({
            sceneCount: 2,
            scenes: [{ components: [] }, { components: ['board'] }],
        });
        expect(line?.kinds).toBe('no drawing 1 · board 1');
    });

    it('gives a scene one label even when it carries several components', () => {
        // The line that read "16 scenes - kinetic 12 - nothing 8 - figure 2" summed to 22 because
        // every component was counted as if it were a scene.
        const line = scenesPlanSummary({
            sceneCount: 3,
            scenes: [
                { components: ['kinetic', 'kinetic'] },
                { components: ['figure', 'kinetic'] },
                { components: [] },
            ],
        });
        expect(line?.kinds).toBe('kinetic 1 · figure 1 · no drawing 1');
        const total = (line?.kinds ?? '').split(' · ').reduce((sum, part) => sum + Number(part.split(' ').pop()), 0);
        expect(total).toBe(3);
    });
});
