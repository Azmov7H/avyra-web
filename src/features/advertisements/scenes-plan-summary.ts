/**
 * One line describing what a drawn plan intends.
 *
 * A person should be able to see a plan that draws nine kinetic scenes without paying a render to
 * find out, so the count and the kinds are stated plainly. A scene with no components is reported
 * as "nothing", because that is what it draws and it is the state worth catching.
 */
export const scenesPlanSummary = (
    plan:
        | { sceneCount: number; scenes: Array<{ components: string[] }> }
        | null
        | undefined,
    /**
     * What to call a kind on screen. The kinds are the engine's own names, which are English and
     * mean nothing to a person reading the page in Arabic; the caller supplies the words. The
     * default keeps them as they are, so a caller that only counts still gets a line.
     */
    labelKind: (kind: string) => string = (kind) => kind
): { count: number; kinds: string } | null => {
    if (!plan || plan.sceneCount === 0) return null;
    // One scene, one label. Counting every component made the line add up to more than the film: a
    // scene carrying two kinetic rows and a figure was counted three times, and the numbers beside
    // "16 scenes" summed to 22, which reads as a plan that contradicts itself. The label a scene
    // gets is the medium that carries it - its first drawn component, or kinetic when words are all
    // it has. "no drawing" is said plainly rather than "nothing": a scene with no drawn component
    // still has the photograph behind it, and calling that nothing was the other half of the
    // confusion.
    const counts = new Map<string, number>();
    for (const scene of plan.scenes) {
        const drawn = scene.components.filter((kind) => kind !== 'kinetic');
        const label = drawn[0] ?? (scene.components.length > 0 ? 'kinetic' : 'no drawing');
        counts.set(label, (counts.get(label) ?? 0) + 1);
    }
    const kinds = [...counts.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([kind, n]) => `${labelKind(kind)} ${n}`)
        .join(' · ');
    return { count: plan.sceneCount, kinds };
};
