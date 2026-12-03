import { useTranslations } from "next-intl";

const keys = ["oneSignIn", "byRole", "passwords"] as const;

export function AccessSection() {
  const t = useTranslations("home.access");

  return (
    <section className="border-y border-(--dg-line) bg-(--dg-surface)">
      <div className="mx-auto w-full max-w-6xl px-5 py-16">
        <h2 className="mb-10 max-w-2xl text-3xl font-bold">{t("title")}</h2>
        <dl className="grid gap-10 md:grid-cols-3">
          {keys.map((key) => (
            <div key={key} className="space-y-2">
              <dt className="text-lg font-semibold">{t(`points.${key}.title`)}</dt>
              <dd className="text-(--dg-muted)">{t(`points.${key}.text`)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
