"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { SaveLifestyleSchema } from "../../../entities/lifestyle";
import { saveLifestyleController } from "../../interface-adapters/lifestyle";

/** Adds a lifestyle entry or changes one (`entryId`), through the gateway. */
export const saveLifestyleAction = permissionAction("observation:create")
  .metadata({ name: "nurse.lifestyle.save" })
  .inputSchema(SaveLifestyleSchema)
  .action(async ({ parsedInput }) => saveLifestyleController(parsedInput));
