/** A test (ActivityDefinition) as the dependency check reads it. */
export interface SpecimenTestRequirements {
  id: string;
  name?: string | null;
  title?: string | null;
  specimenRequirement?: { reference?: string | null }[] | null;
}

/**
 * The tests whose `specimenRequirement` names this SpecimenDefinition, as `{ id, name }`. The reference is
 * matched whole (`SpecimenDefinition/sp-1` is not `SpecimenDefinition/sp-10`), relative or absolute.
 */
export function testsAskingForSpecimen(
  tests: readonly SpecimenTestRequirements[],
  definitionId: string,
): { id: string; name: string }[] {
  const target = `SpecimenDefinition/${definitionId}`;
  return tests
    .filter((test) =>
      (test.specimenRequirement ?? []).some((ref) => ref.reference === target || ref.reference?.endsWith(`/${target}`)),
    )
    .map((test) => ({ id: test.id, name: test.title || test.name || test.id }));
}

