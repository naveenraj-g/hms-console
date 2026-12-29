import type { CodeableConcept, Reference } from "@/modules/shared/entities/fhir";
import type { DeviceDefinitionCommand } from "../../domain/device-definitions.service";

const hasConcept = (c: CodeableConcept): boolean =>
  Boolean(c.text.trim() || c.coding.some((item) => Boolean(item.code.trim() || item.display.trim())));

const hasRef = (r: Reference): boolean => Boolean(r.reference.trim() || r.display.trim());

/** Trims text and drops empty rows before sending to the gateway. */
export function normaliseDeviceDefinition(command: DeviceDefinitionCommand): DeviceDefinitionCommand {
  return {
    ...command,
    deviceName: command.deviceName
      .map((d) => ({ name: d.name.trim(), type: d.type }))
      .filter((d) => Boolean(d.name)),
    manufacturerString: command.manufacturerString.trim(),
    manufacturerReference: {
      reference: command.manufacturerReference.reference.trim(),
      display: command.manufacturerReference.display.trim(),
    },
    modelNumber: command.modelNumber.trim(),
    version: command.version.map((v) => v.trim()).filter(Boolean),
    owner: {
      reference: hasRef(command.owner) ? command.owner.reference.trim() : "",
      display: hasRef(command.owner) ? command.owner.display.trim() : "",
    },
    parentDevice: {
      reference: command.parentDevice.reference.trim(),
      display: command.parentDevice.display.trim(),
    },
    specialization: command.specialization
      .map((s) => ({ systemType: s.systemType.trim(), version: s.version.trim() }))
      .filter((s) => Boolean(s.systemType || s.version)),
    capability: command.capability.filter((c) => Boolean(hasConcept(c.type) || c.description.some(hasConcept))),
    udiDeviceIdentifier: command.udiDeviceIdentifier
      .map((u) => ({
        deviceIdentifier: u.deviceIdentifier.trim(),
        issuer: u.issuer.trim(),
        jurisdiction: u.jurisdiction.trim(),
      }))
      .filter((u) => Boolean(u.deviceIdentifier || u.issuer || u.jurisdiction)),
    onlineInformation: command.onlineInformation.trim(),
    url: command.url.trim(),
    note: command.note.trim(),
  };
}
