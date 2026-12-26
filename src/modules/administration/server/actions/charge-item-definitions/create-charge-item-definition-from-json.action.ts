"use server";

import { FhirJsonImportSchema } from "@/modules/shared/entities/fhir";
import { permissionAction } from "@/modules/shared/server/actions";
import { createChargeItemDefinitionFromJsonController } from "../../interface-adapters/charge-item-definitions";

/** Creates a charge item definition from pasted FHIR JSON. Needs `charge_item_definition:create`. */
export const createChargeItemDefinitionFromJsonAction = permissionAction("charge_item_definition:create")
  .metadata({ name: "administration.chargeItemDefinition.createFromJson" })
  .inputSchema(FhirJsonImportSchema)
  .action(async ({ parsedInput }) => createChargeItemDefinitionFromJsonController(parsedInput.json));

