import type { ActivityDefinitionCommand } from "../../domain/activity-definitions.service";

/** Trims text and drops empty references before sending to the gateway. */
export function normaliseActivityDefinition(command: ActivityDefinitionCommand): ActivityDefinitionCommand {
  return {
    ...command,
    title: command.title.trim(),
    name: command.name.trim(),
    subtitle: command.subtitle.trim(),
    description: command.description.trim(),
    usage: command.usage.trim(),
    purpose: command.purpose.trim(),
    url: command.url.trim(),
    version: command.version.trim(),
    publisher: command.publisher.trim(),
    copyright: command.copyright.trim(),
    specimenRequirement: command.specimenRequirement.filter((r) => Boolean(r.reference.trim())),
    observationResultRequirement: command.observationResultRequirement.filter((r) => Boolean(r.reference.trim())),
  };
}
