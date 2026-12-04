import { z } from "zod";

/** What the demo form can ask the server to do, so every error path can be seen. */
export const DEMO_OUTCOMES = ["success", "conflict", "forbidden", "upstream", "crash"] as const;
export type DemoOutcome = (typeof DEMO_OUTCOMES)[number];

/**
 * One schema for the browser form AND the server action. Messages are not written here: Zod's own
 * issues become translation keys (see shared/entities/validation), so they follow the user's language.
 */
export const DemoFormSchema = z.object({
  name: z.string().min(3).max(60),
  email: z.email(),
  contacts: z.array(z.object({ phone: z.string().min(7).max(15) })).min(1).max(3),
  note: z.string().max(80),
  outcome: z.enum(DEMO_OUTCOMES),
});
export type TDemoForm = z.infer<typeof DemoFormSchema>;
