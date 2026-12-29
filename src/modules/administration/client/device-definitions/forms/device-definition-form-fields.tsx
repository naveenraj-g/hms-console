"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useFieldArray, useWatch, type UseFormReturn } from "react-hook-form";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ConceptListField,
  ContactPointFields,
  IdentifierFields,
  RowList,
} from "@/modules/shared/client/fhir";
import { FormConcept, FormInput, FormSelect, FormTextarea, useErrorTab } from "@/modules/shared/client/forms";
import { emptyContactPoint, emptyIdentifier } from "@/modules/shared/entities/fhir";
import {
  DEVICE_NAME_TYPES,
  emptyDeviceCapability,
  emptyDeviceName,
  emptyDeviceSpecialization,
  emptyDeviceUdi,
  type TDeviceDefinitionForm,
} from "../../../entities/device-definition";

const RESOURCE = "DeviceDefinition";

type TabId = "basic" | "capabilities" | "udi" | "identifiers";

const TAB_FIELDS: Record<TabId, (keyof TDeviceDefinitionForm)[]> = {
  basic: [
    "deviceName",
    "type",
    "manufacturerString",
    "manufacturerReference",
    "modelNumber",
    "version",
    "owner",
    "parentDevice",
    "safety",
    "note",
  ],
  capabilities: ["specialization", "capability"],
  udi: ["udiDeviceIdentifier", "contact", "onlineInformation", "url"],
  identifiers: ["identifier"],
};
const TAB_ORDER = Object.keys(TAB_FIELDS) as TabId[];

/**
 * Every field of a DeviceDefinition, in tabs, shared by the create and edit forms.
 */
export function DeviceDefinitionFormFields({
  form,
  serverError,
}: {
  form: UseFormReturn<TDeviceDefinitionForm>;
  serverError: unknown;
}) {
  const f = useTranslations("administration.deviceDefinitions.form");
  const { control, formState } = form;
  const [tab, setTab] = useState<TabId>("basic");

  const manufacturerString = useWatch({ control, name: "manufacturerString" });
  const manufacturerRef = useWatch({ control, name: "manufacturerReference" });
  const hasManufacturerText = Boolean(manufacturerString?.trim());
  const hasManufacturerRef = Boolean(manufacturerRef?.reference?.trim() || manufacturerRef?.display?.trim());

  const deviceNames = useFieldArray({ control, name: "deviceName" });
  const versions = useFieldArray({ control, name: "version" as never });
  const specializations = useFieldArray({ control, name: "specialization" });
  const capabilities = useFieldArray({ control, name: "capability" });
  const udis = useFieldArray({ control, name: "udiDeviceIdentifier" });
  const contacts = useFieldArray({ control, name: "contact" });
  const identifiers = useFieldArray({ control, name: "identifier" });

  const counts: Record<TabId, number> = {
    basic: 0,
    capabilities: specializations.fields.length + capabilities.fields.length,
    udi: udis.fields.length + contacts.fields.length,
    identifiers: identifiers.fields.length,
  };
  const withErrors = useErrorTab(TAB_ORDER, TAB_FIELDS, formState, serverError, setTab);

  return (
    <Tabs value={tab} onValueChange={(value) => setTab(value as TabId)}>
      <TabsList variant="line" className="h-auto! w-full flex-wrap justify-start" aria-label={f("tabs.label")}>
        {TAB_ORDER.map((id) => (
          <TabsTrigger key={id} value={id} className="h-auto! flex-none gap-2 py-1.5">
            {f(`tabs.${id}`)}
            {counts[id] > 0 ? <Badge variant="secondary">{counts[id]}</Badge> : null}
            {withErrors.has(id) ? (
              <>
                <span aria-hidden="true" className="size-2 rounded-full bg-destructive" />
                <span className="sr-only">{f("tabs.needsAttention")}</span>
              </>
            ) : null}
          </TabsTrigger>
        ))}
      </TabsList>

      <TabsContent value="basic" keepMounted className="space-y-6 pt-4">
        <div className="space-y-2">
          <h3 className="text-sm font-medium">{f("basic.deviceName")}</h3>
          <p className="text-sm text-muted-foreground">{f("basic.deviceNameHelp")}</p>
          <RowList
            rows={deviceNames.fields}
            addLabel={f("basic.addDeviceName")}
            onAdd={() => deviceNames.append(emptyDeviceName())}
            onRemove={deviceNames.remove}
          >
            {(index) => (
              <div className="grid gap-4 sm:grid-cols-2">
                <FormInput control={control} name={`deviceName.${index}.name`} label={f("basic.nameValue")} />
                <FormSelect control={control} name={`deviceName.${index}.type`} label={f("basic.nameType")}>
                  <option value="">{f("basic.noneOption")}</option>
                  {DEVICE_NAME_TYPES.map((nt) => (
                    <option key={nt} value={nt}>
                      {f(`basic.nameTypes.${nt}`)}
                    </option>
                  ))}
                </FormSelect>
              </div>
            )}
          </RowList>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormConcept
            control={control}
            name="type"
            resource={RESOURCE}
            field="type"
            label={f("basic.type")}
            description={f("basic.typeHelp")}
          />
          <FormInput control={control} name="modelNumber" label={f("basic.modelNumber")} />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <FormInput
            control={control}
            name="manufacturerString"
            label={f("basic.manufacturerString")}
            description={f("basic.manufacturerHelp")}
            disabled={hasManufacturerRef}
          />
          <FormInput
            control={control}
            name="manufacturerReference.display"
            label={f("basic.manufacturerReferenceDisplay")}
            disabled={hasManufacturerText}
          />
          <FormInput
            control={control}
            name="manufacturerReference.reference"
            label={f("basic.manufacturerReference")}
            disabled={hasManufacturerText}
          />
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-medium">{f("basic.version")}</h3>
          <RowList
            rows={versions.fields}
            addLabel={f("basic.addVersion")}
            onAdd={() => versions.append("")}
            onRemove={versions.remove}
          >
            {(index) => <FormInput control={control} name={`version.${index}`} label={f("basic.versionItem")} />}
          </RowList>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormInput control={control} name="owner.display" label={f("basic.ownerDisplay")} />
          <FormInput control={control} name="owner.reference" label={f("basic.owner")} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormInput control={control} name="parentDevice.display" label={f("basic.parentDeviceDisplay")} />
          <FormInput control={control} name="parentDevice.reference" label={f("basic.parentDevice")} />
        </div>

        <ConceptListField
          control={control}
          name="safety"
          resource={RESOURCE}
          field="safety"
          title={f("basic.safety")}
          help={f("basic.safetyHelp")}
          add={f("basic.addSafety")}
        />

        <FormTextarea control={control} name="note" label={f("basic.note")} />
      </TabsContent>

      <TabsContent value="capabilities" keepMounted className="space-y-6 pt-4">
        <div className="space-y-2">
          <h3 className="text-sm font-medium">{f("capabilities.specialization")}</h3>
          <p className="text-sm text-muted-foreground">{f("capabilities.specializationHelp")}</p>
          <RowList
            rows={specializations.fields}
            addLabel={f("capabilities.addSpecialization")}
            onAdd={() => specializations.append(emptyDeviceSpecialization())}
            onRemove={specializations.remove}
          >
            {(index) => (
              <div className="grid gap-4 sm:grid-cols-2">
                <FormInput
                  control={control}
                  name={`specialization.${index}.systemType`}
                  label={f("capabilities.systemType")}
                />
                <FormInput
                  control={control}
                  name={`specialization.${index}.version`}
                  label={f("capabilities.specVersion")}
                />
              </div>
            )}
          </RowList>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-medium">{f("capabilities.capability")}</h3>
          <p className="text-sm text-muted-foreground">{f("capabilities.capabilityHelp")}</p>
          <RowList
            rows={capabilities.fields}
            addLabel={f("capabilities.addCapability")}
            onAdd={() => capabilities.append(emptyDeviceCapability())}
            onRemove={capabilities.remove}
          >
            {(index) => (
              <div className="space-y-4">
                <FormConcept
                  control={control}
                  name={`capability.${index}.type`}
                  resource={RESOURCE}
                  field="capability.type"
                  label={f("capabilities.capabilityType")}
                />
                <ConceptListField
                  control={control}
                  name={`capability.${index}.description`}
                  resource={RESOURCE}
                  field="capability.description"
                  title={f("capabilities.capabilityDescription")}
                  help={f("capabilities.capabilityDescriptionHelp")}
                  add={f("capabilities.addDescription")}
                />
              </div>
            )}
          </RowList>
        </div>
      </TabsContent>

      <TabsContent value="udi" keepMounted className="space-y-6 pt-4">
        <div className="space-y-2">
          <h3 className="text-sm font-medium">{f("udi.udiDeviceIdentifier")}</h3>
          <p className="text-sm text-muted-foreground">{f("udi.udiHelp")}</p>
          <RowList
            rows={udis.fields}
            addLabel={f("udi.addUdi")}
            onAdd={() => udis.append(emptyDeviceUdi())}
            onRemove={udis.remove}
          >
            {(index) => (
              <div className="grid gap-4 sm:grid-cols-3">
                <FormInput
                  control={control}
                  name={`udiDeviceIdentifier.${index}.deviceIdentifier`}
                  label={f("udi.deviceIdentifier")}
                />
                <FormInput control={control} name={`udiDeviceIdentifier.${index}.issuer`} label={f("udi.issuer")} />
                <FormInput
                  control={control}
                  name={`udiDeviceIdentifier.${index}.jurisdiction`}
                  label={f("udi.jurisdiction")}
                />
              </div>
            )}
          </RowList>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-medium">{f("udi.contact")}</h3>
          <RowList
            rows={contacts.fields}
            addLabel={f("udi.addContact")}
            onAdd={() => contacts.append(emptyContactPoint())}
            onRemove={contacts.remove}
          >
            {(index) => (
              <ContactPointFields
                control={control as never}
                base={`contact.${index}`}
                resource={RESOURCE}
                element="contact"
              />
            )}
          </RowList>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormInput control={control} name="onlineInformation" label={f("udi.onlineInformation")} />
          <FormInput control={control} name="url" label={f("udi.url")} />
        </div>
      </TabsContent>

      <TabsContent value="identifiers" keepMounted className="space-y-4 pt-4">
        <div className="space-y-1">
          <h3 className="text-sm font-medium">{f("identifiers.title")}</h3>
          <p className="text-sm text-muted-foreground">{f("identifiers.help")}</p>
        </div>
        <RowList
          rows={identifiers.fields}
          addLabel={f("identifiers.add")}
          onAdd={() => identifiers.append(emptyIdentifier())}
          onRemove={identifiers.remove}
        >
          {(index) => (
            <IdentifierFields
              control={control as never}
              base={`identifier.${index}`}
              resource={RESOURCE}
              element="identifier"
            />
          )}
        </RowList>
      </TabsContent>
    </Tabs>
  );
}
