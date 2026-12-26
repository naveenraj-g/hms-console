import "server-only";
import type { Locale } from "next-intl";

/** What an email template produces: the subject line, the HTML message and its plain-text twin. */
export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

/** What a plain-text template produces (WhatsApp, SMS): just the message. */
export interface RenderedText {
  text: string;
}

/** One message: an id, and a function from its values to the finished message. */
export interface NoticeTemplate<Params, Rendered> {
  readonly id: string;
  render(params: Params, locale: Locale): Promise<Rendered>;
}

export type EmailTemplate<Params> = NoticeTemplate<Params, RenderedEmail>;
export type TextTemplate<Params> = NoticeTemplate<Params, RenderedText>;

export function defineEmailTemplate<Params>(id: string, render: EmailTemplate<Params>["render"]): EmailTemplate<Params> {
  return { id, render };
}

export function defineTextTemplate<Params>(id: string, render: TextTemplate<Params>["render"]): TextTemplate<Params> {
  return { id, render };
}

type ParamsOf<T> = T extends NoticeTemplate<infer P, unknown> ? P : never;
type RenderedOf<T> = T extends NoticeTemplate<never, infer R> ? R : never;

export interface NoticeRegistry<Templates extends Record<string, NoticeTemplate<never, unknown>>> {
  readonly ids: (keyof Templates & string)[];
  /** Renders one template by id; the values must be the ones that template asks for (checked by the compiler). */
  render<Id extends keyof Templates & string>(id: Id, params: ParamsOf<Templates[Id]>, locale?: Locale): Promise<RenderedOf<Templates[Id]>>;
}

/** The language used when the patient's own is unknown (not stored yet). */
export const DEFAULT_NOTICE_LOCALE: Locale = "en";

/**
 * The register of a module's templates (emails and plain-text messages). A module builds its own
 * (`createNoticeRegistry({ "appointment-booked": ... })`), so a template lives next to the feature that sends it, and an id
 * that does not exist is a compile error. The record key must equal the template's `id`.
 */
export function createNoticeRegistry<const Templates extends Record<string, NoticeTemplate<never, unknown>>>(templates: Templates): NoticeRegistry<Templates> {
  for (const [key, template] of Object.entries(templates)) {
    if (template.id !== key) throw new Error(`Notice template registered as "${key}" calls itself "${template.id}"`);
  }
  return {
    ids: Object.keys(templates) as (keyof Templates & string)[],
    render: (id, params, locale = DEFAULT_NOTICE_LOCALE) =>
      (templates[id] as unknown as NoticeTemplate<typeof params, never>).render(params, locale) as never,
  };
}
