/** A test (ActivityDefinition) as the dependency check reads it. */
export interface TestRequirements {
  id: string;
  name?: string | null;
  title?: string | null;
  observationResultRequirement?: { reference?: string | null }[] | null;
}

/**
 * The tests whose `observationResultRequirement` names this ObservationDefinition, as `{ id, name }`. The reference is
 * matched whole (`ObservationDefinition/obs-al` is not `ObservationDefinition/obs-albumin`), relative or absolute.
 */
export function testsAskingFor(tests: readonly TestRequirements[], definitionId: string): { id: string; name: string }[] {
  const target = `ObservationDefinition/${definitionId}`;
  return tests
    .filter((test) => (test.observationResultRequirement ?? []).some((ref) => ref.reference === target || ref.reference?.endsWith(`/${target}`)))
    .map((test) => ({ id: test.id, name: test.title || test.name || test.id }));
}
