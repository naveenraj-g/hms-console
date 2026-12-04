"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { LocationFormSchema } from "../../entities/location";
import { createLocationController } from "../interface-adapters/locations/location.controllers";

/** Creates a location. Needs `location:create` (checked here, and again by the gateway from the token). */
export const createLocationAction = permissionAction("location:create")
  .metadata({ name: "administration.location.create" })
  .inputSchema(LocationFormSchema)
  .action(async ({ parsedInput }) => createLocationController(parsedInput));
