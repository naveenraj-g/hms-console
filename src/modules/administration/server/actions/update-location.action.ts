"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { LocationUpdateSchema } from "../../entities/location";
import { updateLocationController } from "../interface-adapters/locations/location.controllers";

/** Updates a location. Needs `location:update`. */
export const updateLocationAction = permissionAction("location:update")
  .metadata({ name: "administration.location.update" })
  .inputSchema(LocationUpdateSchema)
  .action(async ({ parsedInput }) => updateLocationController(parsedInput));
