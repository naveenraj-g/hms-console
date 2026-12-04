import { ValidationError } from "@/modules/shared/server/errors";
import type { TEndpointForm } from "../../../entities/endpoint";

/**
 * Business rules for what the user entered, applied on create and update: the address is required, and a
 * header must look like "Name: value" (a header without a name cannot be sent).
 */
export function normaliseEndpoint(command: TEndpointForm): TEndpointForm {
  const address = command.address.trim();
  if (!address) throw new ValidationError("Address is required", { address: ["validation.required"] });

  command.headers.forEach((header, index) => {
    if (!/^[^\s:]+:\s*\S.*$/.test(header.value.trim())) {
      throw new ValidationError("Invalid header", { [`headers.${index}.value`]: ["validation.invalidFormat"] });
    }
  });
  return { ...command, address, payloadMimeTypes: [...new Map(command.payloadMimeTypes.map((m) => [m.value.trim(), { value: m.value.trim() }])).values()] };
}
