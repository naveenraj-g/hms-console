import "server-only";
import type { Locale } from "next-intl";

/** What a template produces: the subject line, the HTML message and its plain-text twin. */
export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

/** One email: an id, and a function from its values to the finished message. */
export interface EmailTemplate<Params> {
  readonly id: string;
  render(params: Params, locale: Locale): Promise<RenderedEmail>;
}

export function defineEmailTemplate<Params>(id: string, render: EmailTemplate<Params>["render"]): EmailTemplate<Params> {
  return { id, render };
}

type ParamsOf<T> = T extends EmailTemplate<infer P> ? P : never;

export interface NoticeRegistry<Templates extends Record<string, EmailTemplate<never>>> {
  readonly ids: (keyof Templates & string)[];
  /** Renders one template by id; the values must be the ones that template asks for (checked by the compiler). */
  render<Id extends keyof Templates & string>(id: Id, params: ParamsOf<Templates[Id]>, locale?: Locale): Promise<RenderedEmail>;
}

/** The language used when the patient's own is unknown (not stored yet). */
export const DEFAULT_NOTICE_LOCALE: Locale = "en";

/**
 * The register of a module's templates. A module builds its own (`createNoticeRegistry({ "appointment-booked": ... })`),
 * so a template lives next to the feature that sends it, and an id that does not exist is a compile error.
 * The record key must equal the template's `id`.
 */
export function createNoticeRegistry<const Templates extends Record<string, EmailTemplate<never>>>(templates: Templates): NoticeRegistry<Templates> {
  for (const [key, template] of Object.entries(templates)) {
    if (template.id !== key) throw new Error(`Notice template registered as "${key}" calls itself "${template.id}"`);
  }
  return {
    ids: Object.keys(templates) as (keyof Templates & string)[],
    render: (id, params, locale = DEFAULT_NOTICE_LOCALE) =>
      (templates[id] as unknown as EmailTemplate<typeof params>).render(params, locale),
  };
}
