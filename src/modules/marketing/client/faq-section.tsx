import { useTranslations } from "next-intl";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const keys = ["allModules", "fhir", "signIn", "resources"] as const;

export function FaqSection() {
  const t = useTranslations("home.faq");

  return (
    <section className="mx-auto w-full max-w-3xl px-5 py-16">
      <h2 className="mb-6 text-3xl font-bold">{t("title")}</h2>
      <Accordion className="rounded-xl border border-(--dg-line) bg-(--dg-surface) px-5">
        {keys.map((key) => (
          <AccordionItem key={key} value={key}>
            <AccordionTrigger className="py-4 text-base">{t(`items.${key}.q`)}</AccordionTrigger>
            <AccordionContent className="text-base text-(--dg-muted)">{t(`items.${key}.a`)}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}
