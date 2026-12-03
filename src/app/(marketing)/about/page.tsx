import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/modules/client/marketing/page-header";

export const metadata: Metadata = {
  title: "About | DrGodly HMS",
  description: "What DrGodly HMS is, how it is built, and the principles behind it.",
};

const principles = [
  {
    title: "One record, many teams",
    text: "A hospital is many departments working on the same person. The system should hold one record they all share, not a copy per department.",
  },
  {
    title: "Standards over private formats",
    text: "Data is stored as FHIR R4 resources. It stays understandable outside our own screens, now and later.",
  },
  {
    title: "Modular by design",
    text: "Each department has its own module. Hospitals adopt what they need and add the rest when they are ready.",
  },
  {
    title: "Identity in one place",
    text: "Sign-in, roles and organisations are managed centrally in DrGodly IAM. Modules ask who someone is; they don't each keep their own passwords.",
  },
];

const parts = [
  {
    name: "Console",
    text: "This web application. Staff sign in here and open the modules their role allows.",
  },
  {
    name: "FHIR server",
    text: "The backend that stores and serves records as FHIR R4 resources.",
  },
  {
    name: "DrGodly IAM",
    text: "The identity service. It handles sign-in, consent, roles and organisations, and issues the tokens the console and backend trust.",
  },
];

export default function AboutPage() {
  return (
    <>
      <PageHeader
        title="About DrGodly HMS"
        intro="DrGodly HMS is a hospital management system made of separate modules that share one FHIR R4 patient record."
      />

      <section className="mx-auto w-full max-w-6xl px-5 pb-14">
        <h2 className="mb-8 text-3xl font-bold">What we believe</h2>
        <dl className="grid gap-x-12 gap-y-8 md:grid-cols-2">
          {principles.map((p) => (
            <div key={p.title} className="space-y-2">
              <dt className="text-lg font-semibold">{p.title}</dt>
              <dd className="dg-prose text-(--dg-muted)">{p.text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="border-y border-(--dg-line) bg-(--dg-surface)">
        <div className="mx-auto w-full max-w-6xl px-5 py-14">
          <h2 className="mb-8 text-3xl font-bold">How it fits together</h2>
          <ul className="grid gap-8 md:grid-cols-3">
            {parts.map((p) => (
              <li key={p.name} className="space-y-2">
                <h3 className="text-lg font-semibold">{p.name}</h3>
                <p className="text-(--dg-muted)">{p.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto flex w-full max-w-6xl flex-wrap gap-3 px-5 py-14">
        <Link href="/modules" className={cn(buttonVariants({ size: "lg" }))}>
          Browse modules
        </Link>
        <Link href="/fhir" className={cn(buttonVariants({ size: "lg", variant: "outline" }))}>
          How FHIR is used
        </Link>
      </section>
    </>
  );
}
