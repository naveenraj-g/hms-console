import { z } from "zod";

/**
 * What the gateway returns for each FHIR datatype (see fragments.ts). GraphQL returns `null` for a
 * missing element, so every field is `nullish`. Resources compose these into their own node schema.
 */
export const PeriodNodeSchema = z.object({ start: z.string().nullish(), end: z.string().nullish() });
export const CodingNodeSchema = z.object({
  system: z.string().nullish(),
  code: z.string().nullish(),
  display: z.string().nullish(),
});
export const CodeableConceptNodeSchema = z.object({
  coding: z.array(CodingNodeSchema).nullish(),
  text: z.string().nullish(),
});
export const IdentifierNodeSchema = z.object({
  use: z.string().nullish(),
  type: CodeableConceptNodeSchema.nullish(),
  system: z.string().nullish(),
  value: z.string().nullish(),
  period: PeriodNodeSchema.nullish(),
});
export const ContactPointNodeSchema = z.object({
  system: z.string().nullish(),
  value: z.string().nullish(),
  use: z.string().nullish(),
  rank: z.number().nullish(),
  period: PeriodNodeSchema.nullish(),
});
export const AddressNodeSchema = z.object({
  use: z.string().nullish(),
  type: z.string().nullish(),
  text: z.string().nullish(),
  line: z.array(z.string()).nullish(),
  city: z.string().nullish(),
  district: z.string().nullish(),
  state: z.string().nullish(),
  postalCode: z.string().nullish(),
  country: z.string().nullish(),
  period: PeriodNodeSchema.nullish(),
});
export const HumanNameNodeSchema = z.object({
  use: z.string().nullish(),
  text: z.string().nullish(),
  family: z.string().nullish(),
  given: z.array(z.string()).nullish(),
  prefix: z.array(z.string()).nullish(),
  suffix: z.array(z.string()).nullish(),
  period: PeriodNodeSchema.nullish(),
});
export const MetaNodeSchema = z.object({
  versionId: z.string().nullish(),
  lastUpdated: z.string().nullish(),
  extension: z.array(z.object({ url: z.string(), valueString: z.string().nullish(), valueDateTime: z.string().nullish() })).nullish(),
});
export const ReferenceNodeSchema = z.object({
  reference: z.string().nullish(),
  display: z.string().nullish(),
});

export type PeriodNode = z.infer<typeof PeriodNodeSchema>;
export type CodingNode = z.infer<typeof CodingNodeSchema>;
export type CodeableConceptNode = z.infer<typeof CodeableConceptNodeSchema>;
export type IdentifierNode = z.infer<typeof IdentifierNodeSchema>;
export type ContactPointNode = z.infer<typeof ContactPointNodeSchema>;
export type AddressNode = z.infer<typeof AddressNodeSchema>;
export type HumanNameNode = z.infer<typeof HumanNameNodeSchema>;
export type ReferenceNode = z.infer<typeof ReferenceNodeSchema>;
