import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";
import { CreateLocationForm } from "@/modules/administration/client/locations/forms/create-location-form";
import { createLocationAction, createLocationFromJsonAction } from "@/modules/administration/server/actions/locations";
import { unstable_rethrow } from "next/navigation";
import { FhirCreateTabs } from "@/modules/shared/client/fhir";
import { getLocationController } from "@/modules/administration/server/interface-adapters/locations";
import { PHYSICAL_TYPE_DISPLAY, PHYSICAL_TYPE_SYSTEM, physicalTypeCodeOf, suggestChildPhysicalType } from "@/modules/administration/entities/location";
import { emptyCodeableConcept, emptyReference } from "@/modules/shared/entities/fhir";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";

const EXAMPLE = `{
  "resourceType": "Location",
  "name": "Ward 3",
  "status": "active"
}`;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("administration.locations.create");
  return { title: t("meta.title") };
}

type Props = PageProps<"/[locale]/administration/locations/new">;

export default async function NewLocationPage({ searchParams }: Props) {
  const t = await getTranslations("administration.locations.create");

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">{t("intro")}</p>
      </header>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Form searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

/**
 * "Add inside" opens this page with `?partOf=<id>`: the parent is read here (the id is untrusted), chosen in the form,
 * and the kind of place that usually goes inside it (a room in a ward) is suggested.
 */
async function startFromUrl(searchParams: Props["searchParams"]) {
  const id = (await searchParams).partOf;
  if (typeof id !== "string" || !/^[A-Za-z0-9\-.]{1,64}$/.test(id)) return undefined;
  try {
    const parent = await getLocationController(id);
    if (parent.status !== "active") return undefined;
    const code = suggestChildPhysicalType(physicalTypeCodeOf(parent.physicalType));
    return {
      partOf: { ...emptyReference(), reference: `Location/${parent.id}`, display: parent.name },
      physicalType: { ...emptyCodeableConcept(), coding: [{ system: PHYSICAL_TYPE_SYSTEM, code, display: PHYSICAL_TYPE_DISPLAY[code] ?? code }] },
    };
  } catch (error) {
    unstable_rethrow(error);
    return undefined;
  }
}

async function Form({ searchParams }: { searchParams: Props["searchParams"] }) {
  // Creating needs the FHIR permission itself; the menu permission only opens the list.
  await requirePermission("location:create");
  const initial = await startFromUrl(searchParams);
  return (
    <FhirCreateTabs
      form={<CreateLocationForm action={createLocationAction} initial={initial} />}
      jsonAction={createLocationFromJsonAction}
      example={EXAMPLE}
      successHref="/administration/locations"
      cancelHref="/administration/locations"
      resetKey={initial?.partOf.reference}
    />
  );
}
