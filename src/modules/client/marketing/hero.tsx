import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { FhirPanel } from "./fhir-panel";

export function Hero() {
  return (
    <section className="mx-auto grid w-full max-w-6xl items-center gap-12 px-5 pt-16 pb-12 lg:grid-cols-[1.05fr_1fr] lg:pt-24">
      <div className="space-y-7">
        <h1 className="text-4xl font-bold sm:text-5xl lg:text-[3.5rem]">
          Every department works from one patient record.
        </h1>
        <p className="dg-prose text-lg text-(--dg-muted)">
          DrGodly HMS covers registration, billing, labs, pharmacy and wards on a FHIR R4 backend.
          Each module reads and writes the same standard resources, so nothing is typed in twice.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href="/modules" className={cn(buttonVariants({ size: "lg" }))}>
            Browse modules
          </Link>
          <Link href="/fhir" className={cn(buttonVariants({ size: "lg", variant: "outline" }))}>
            How FHIR is used
          </Link>
        </div>
      </div>
      <FhirPanel />
    </section>
  );
}
