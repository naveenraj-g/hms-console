import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const faqs = [
  {
    q: "Do we have to use every module?",
    a: "No. Modules are separate, so a hospital can use the ones it needs. Because they share one record, adding another module later doesn't mean re-entering patient data.",
  },
  {
    q: "What does FHIR R4 change for us in practice?",
    a: "Data is stored in a published standard format instead of a private one. Modules agree on what a patient, visit or lab result looks like, and exchanging records with other FHIR systems is a mapping job rather than a rebuild.",
  },
  {
    q: "How do staff sign in?",
    a: "Through DrGodly IAM. Staff sign in there once and are returned to the console. Their role and organisation in IAM decide what they can open.",
  },
  {
    q: "Where can I see which resources a module uses?",
    a: "Each module page lists its FHIR resources and links to the HL7 definition. The FHIR page shows the same information the other way round: every resource and the modules that use it.",
  },
];

export function FaqSection() {
  return (
    <section className="mx-auto w-full max-w-3xl px-5 py-16">
      <h2 className="mb-6 text-3xl font-bold">Common questions</h2>
      <Accordion className="rounded-xl border border-(--dg-line) bg-(--dg-surface) px-5">
        {faqs.map((f) => (
          <AccordionItem key={f.q} value={f.q}>
            <AccordionTrigger className="py-4 text-base">{f.q}</AccordionTrigger>
            <AccordionContent className="text-base text-(--dg-muted)">{f.a}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}
