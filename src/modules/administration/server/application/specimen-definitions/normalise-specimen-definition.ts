import type { CodeableConcept } from "@/modules/shared/entities/fhir";
import type {
  SpecimenContainer,
  SpecimenHandling,
  SpecimenQuantityForm,
  SpecimenRangeForm,
} from "../../../entities/specimen-definition";
import type { SpecimenDefinitionCommand } from "../../domain/specimen-definitions.service";

const hasQuantity = (q: SpecimenQuantityForm): boolean => Boolean(q.value || q.unit || q.system || q.code);
const hasRange = (r: SpecimenRangeForm): boolean => hasQuantity(r.low) || hasQuantity(r.high);
const hasConcept = (c: CodeableConcept): boolean =>
  Boolean(c.text || c.coding.some((item) => Boolean(item.code || item.display || item.system)));

const hasHandling = (h: SpecimenHandling): boolean =>
  Boolean(
    hasConcept(h.temperatureQualifier) ||
      hasRange(h.temperatureRange) ||
      hasQuantity(h.maxDuration) ||
      h.instruction,
  );

const hasContainer = (c: SpecimenContainer): boolean =>
  Boolean(
    hasConcept(c.material) ||
      hasConcept(c.type) ||
      hasConcept(c.cap) ||
      c.description ||
      hasQuantity(c.capacity) ||
      hasQuantity(c.minimumVolumeQuantity) ||
      c.minimumVolumeString ||
      c.additive.some((a) => hasConcept(a.additiveCodeableConcept)) ||
      c.preparation,
  );

/** Trims text and drops completely empty typeTested/handling/additive rows before sending to the gateway. */
export function normaliseSpecimenDefinition(command: SpecimenDefinitionCommand): SpecimenDefinitionCommand {
  return {
    ...command,
    timeAspect: command.timeAspect.trim(),
    typeTested: command.typeTested
      .map((row) => ({
        ...row,
        requirement: row.requirement.trim(),
        container: {
          ...row.container,
          description: row.container.description.trim(),
          minimumVolumeString: row.container.minimumVolumeString.trim(),
          preparation: row.container.preparation.trim(),
          additive: row.container.additive.filter((a) => hasConcept(a.additiveCodeableConcept)),
        },
        handling: row.handling
          .map((h) => ({ ...h, instruction: h.instruction.trim() }))
          .filter(hasHandling),
      }))
      .filter(
        (row) =>
          Boolean(
            row.isDerived ||
              row.preference === "alternate" ||
              hasConcept(row.type) ||
              hasContainer(row.container) ||
              row.requirement ||
              hasQuantity(row.retentionTime) ||
              row.rejectionCriterion.some(hasConcept) ||
              row.handling.length > 0,
          ),
      ),
  };
}

