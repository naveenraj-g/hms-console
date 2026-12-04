"use server";

import { DemoFormSchema } from "../entities/demo-form";
import { authedAction } from "@/modules/shared/server/actions";
import { ConflictError, ForbiddenError, UpstreamRejectedError } from "@/modules/shared/server/errors";
import { withOperation } from "@/modules/shared/server/logging";

/**
 * Reference action for forms (see /console/examples/form). Any signed-in user may call it. The
 * `outcome` field makes it fail in each way a real action can, so every error path can be tried:
 *  - success    the data comes back;
 *  - conflict   an expected clash (CONFLICT, shown with its message);
 *  - forbidden  no permission (FORBIDDEN);
 *  - upstream   the FHIR server refused one field (UPSTREAM_REJECTED + a field error on contacts.0.phone);
 *  - crash      an unexpected error: the user sees a generic message and a reference, the log has the rest.
 */
export const submitDemoForm = authedAction
  .metadata({ name: "console.demoForm.submit" })
  .inputSchema(DemoFormSchema)
  .action(async ({ parsedInput }) => {
    return withOperation(
      "console.demoForm.submit",
      async () => {
        switch (parsedInput.outcome) {
          case "conflict":
            throw new ConflictError(`A patient called "${parsedInput.name}" already exists.`);
          case "forbidden":
            throw new ForbiddenError("Demo: this account may not do that.");
          case "upstream":
            throw new UpstreamRejectedError("The records server rejected a phone number.", {
              "contacts.0.phone": ["The records server does not accept this phone number."],
            });
          case "crash":
            throw new Error("Demo crash: this text and its stack stay in the server log, never in the browser.");
          default:
            return { name: parsedInput.name, contacts: parsedInput.contacts.length };
        }
      },
      { outcome: parsedInput.outcome },
    );
  });
