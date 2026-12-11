import { useTranslations } from "next-intl";
import type { DoctorOption } from "../../entities/appointment";

/**
 * What a booking takes from the chosen doctor (specialty, category, place, qualification, languages) and when it
 * happens. Not shown on the walk-in screen for now; put `<DoctorDetails doctor={doctor} />` back in to show it.
 */
export function DoctorDetails({ doctor }: { doctor: DoctorOption }) {
  const t = useTranslations("scheduling.appointments.book");
  const rows: [string, string][] = [
    [t("walkIn.specialty"), doctor.specialtyName],
    [t("walkIn.category"), doctor.category],
    [t("walkIn.place"), doctor.location],
    [t("walkIn.qualification"), doctor.qualification],
    [t("walkIn.languages"), doctor.languages.join(", ")],
    [t("walkIn.when"), t("walkIn.now")],
  ];
  return (
    <section aria-label={t("walkIn.details")} className="rounded-lg bg-muted/50 p-4">
      <h3 className="mb-2 text-sm font-medium">{t("walkIn.details")}</h3>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="min-w-0 font-medium break-words">{value || "-"}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
