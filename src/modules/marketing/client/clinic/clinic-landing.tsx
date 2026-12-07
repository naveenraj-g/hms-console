import { MapPinIcon, PhoneIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { BLOOD_TESTS, CLINIC, FACILITIES, PROCEDURES, TREATMENTS, WEEK } from "../../entities/clinic";
import { OpeningHours } from "./opening-hours";

const section = "mx-auto w-full max-w-6xl px-5 py-14 md:py-20";
const heading = "clinic-display text-3xl font-semibold md:text-4xl";

export function ClinicLanding() {
  const t = useTranslations("clinic");

  const hours = {
    title: t("hours.title"),
    openNow: t("hours.openNow"),
    closedNow: t("hours.closedNow"),
    hours: t("hours.range"),
    closed: t("hours.closed"),
    today: t("hours.today"),
    note: t("hours.note"),
    days: Object.fromEntries(WEEK.map((day) => [day, t(`hours.days.${day}`)])) as Record<(typeof WEEK)[number], string>,
  };

  return (
    <>
      <section className={cn(section, "grid items-center gap-10 lg:grid-cols-[1.35fr_1fr] lg:gap-16")}>
        <div>
          <h1 className="clinic-display text-4xl font-bold sm:text-5xl lg:text-6xl">{t("hero.title")}</h1>
          <p className="mt-5 max-w-[52ch] text-lg text-(--dg-muted)">{t("hero.text")}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={CLINIC.phoneHref} className={cn(buttonVariants({ size: "lg" }), "h-12 px-5 text-base")}>
              <PhoneIcon data-icon="inline-start" />
              {CLINIC.phoneDisplay}
            </a>
            <a href={CLINIC.directionsHref} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ size: "lg", variant: "outline" }), "h-12 px-5 text-base")}>
              <MapPinIcon data-icon="inline-start" />
              {t("actions.directions")}
            </a>
          </div>
          <p className="mt-4 text-sm text-(--dg-muted)">{t("hero.appointment")}</p>
        </div>
        <OpeningHours labels={hours} />
      </section>

      <section className="bg-(--dg-primary-soft)">
        <div className={section}>
          <h2 className={heading}>{t("treatments.title")}</h2>
          <ul className="mt-8 grid gap-x-12 sm:grid-cols-2">
            {TREATMENTS.map((key) => (
              <li key={key} className="clinic-display border-t border-(--dg-line) py-4 text-2xl">
                {t(`treatments.items.${key}`)}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className={section}>
        <h2 className={heading}>{t("tests.title")}</h2>
        <div className="mt-8 grid gap-10 md:grid-cols-2">
          <div>
            <h3 className="text-lg font-semibold">{t("tests.proceduresTitle")}</h3>
            <dl className="mt-4 space-y-5">
              {PROCEDURES.map((key) => (
                <div key={key}>
                  <dt className="clinic-display text-2xl">{t(`tests.procedures.${key}.name`)}</dt>
                  <dd className="mt-1 max-w-[46ch] text-(--dg-muted)">{t(`tests.procedures.${key}.text`)}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div>
            <h3 className="text-lg font-semibold">{t("tests.bloodTitle")}</h3>
            <ul className="mt-4 space-y-2">
              {BLOOD_TESTS.map((key) => (
                <li key={key}>{t(`tests.blood.${key}`)}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="border-t border-(--dg-line)">
        <div className={cn(section, "grid gap-10 lg:grid-cols-2")}>
          <div>
            <h2 className={heading}>{t("visit.title")}</h2>
            <ul className="mt-6 space-y-2">
              {FACILITIES.map((key) => (
                <li key={key}>{t(`visit.items.${key}`)}</li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className={heading}>{t("find.title")}</h2>
            <address className="mt-6 text-lg not-italic">
              {CLINIC.addressLines.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
              <a href={CLINIC.phoneHref} className="mt-3 block font-semibold text-(--dg-primary)">
                {CLINIC.phoneDisplay}
              </a>
            </address>
            <a href={CLINIC.directionsHref} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ variant: "outline" }), "mt-6")}>
              <MapPinIcon data-icon="inline-start" />
              {t("actions.directions")}
            </a>
          </div>
        </div>
        <p className="mx-auto w-full max-w-6xl px-5 pb-10 text-sm text-(--dg-muted)">{t("emergency")}</p>
      </section>
    </>
  );
}
