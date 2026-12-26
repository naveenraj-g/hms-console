"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useFieldArray, type Control, type UseFormReturn } from "react-hook-form";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { IdentifierFields, RowList } from "@/modules/shared/client/fhir";
import {
  FormConcept,
  FormInput,
  FormSelect,
  FormSwitch,
  FormTextarea,
  useErrorTab,
} from "@/modules/shared/client/forms";
import { emptyIdentifier, emptyReference } from "@/modules/shared/entities/fhir";
import {
  CHARGE_ITEM_DEFINITION_STATUSES,
  PRICE_COMPONENT_TYPES,
  emptyApplicability,
  emptyPriceComponent,
  emptyPropertyGroup,
  type TChargeItemDefinitionForm,
} from "../../../entities/charge-item-definition";

const RESOURCE = "ChargeItemDefinition";

type TabId = "basic" | "pricing" | "instances" | "applicability" | "identifiers";

const TAB_FIELDS: Record<TabId, (keyof TChargeItemDefinitionForm)[]> = {
  basic: ["title", "name", "status", "url", "version", "publisher", "experimental", "code", "description", "purpose", "copyright"],
  pricing: ["propertyGroup"],
  instances: ["instance"],
  applicability: ["applicability"],
  identifiers: ["identifiers"],
};
const TAB_ORDER = Object.keys(TAB_FIELDS) as TabId[];

function GroupPriceComponents({
  control,
  groupIndex,
}: {
  control: Control<TChargeItemDefinitionForm>;
  groupIndex: number;
}) {
  const f = useTranslations("administration.chargeItemDefinitions.form.pricing");
  const components = useFieldArray({ control, name: `propertyGroup.${groupIndex}.priceComponent` });

  return (
    <RowList
      rows={components.fields}
      addLabel={f("addComponent")}
      onAdd={() => components.append(emptyPriceComponent())}
      onRemove={components.remove}
    >
      {(cIndex) => (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-4">
            <FormSelect
              control={control}
              name={`propertyGroup.${groupIndex}.priceComponent.${cIndex}.type`}
              label={f("type")}
            >
              {PRICE_COMPONENT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {f(`types.${type}`)}
                </option>
              ))}
            </FormSelect>
            <FormInput
              control={control}
              name={`propertyGroup.${groupIndex}.priceComponent.${cIndex}.amountValue`}
              label={f("amount")}
            />
            <FormInput
              control={control}
              name={`propertyGroup.${groupIndex}.priceComponent.${cIndex}.amountCurrency`}
              label={f("currency")}
            />
            <FormInput
              control={control}
              name={`propertyGroup.${groupIndex}.priceComponent.${cIndex}.factor`}
              label={f("factor")}
            />
          </div>
          <FormConcept
            control={control}
            name={`propertyGroup.${groupIndex}.priceComponent.${cIndex}.code`}
            resource={RESOURCE}
            field="propertyGroup.priceComponent.code"
            label={f("code")}
          />
        </div>
      )}
    </RowList>
  );
}

/**
 * Every field of a ChargeItemDefinition (FHIR R5), in tabs, shared by create and edit forms.
 */
export function ChargeItemDefinitionFormFields({
  form,
  serverError,
}: {
  form: UseFormReturn<TChargeItemDefinitionForm>;
  serverError: unknown;
}) {
  const t = useTranslations("administration.chargeItemDefinitions");
  const f = useTranslations("administration.chargeItemDefinitions.form");
  const { control, formState } = form;
  const [tab, setTab] = useState<TabId>("basic");

  const propertyGroups = useFieldArray({ control, name: "propertyGroup" });
  const instances = useFieldArray({ control, name: "instance" });
  const applicabilities = useFieldArray({ control, name: "applicability" });
  const identifiers = useFieldArray({ control, name: "identifiers" });

  const counts: Record<TabId, number> = {
    basic: 0,
    pricing: propertyGroups.fields.length,
    instances: instances.fields.length,
    applicability: applicabilities.fields.length,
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
        <div className="grid gap-4 sm:grid-cols-2">
          <FormInput control={control} name="title" label={f("basic.title")} description={f("basic.titleHelp")} />
          <FormSelect control={control} name="status" label={f("basic.status")}>
            {CHARGE_ITEM_DEFINITION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(`statuses.${s}`)}
              </option>
            ))}
          </FormSelect>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormInput control={control} name="url" label={f("basic.url")} description={f("basic.urlHelp")} />
          <FormInput control={control} name="name" label={f("basic.name")} description={f("basic.nameHelp")} />
        </div>

        <FormConcept
          control={control}
          name="code"
          resource={RESOURCE}
          field="code"
          label={f("basic.code")}
          description={f("basic.codeHelp")}
        />

        <div className="grid gap-4 sm:grid-cols-3">
          <FormInput control={control} name="version" label={f("basic.version")} />
          <FormInput control={control} name="publisher" label={f("basic.publisher")} />
          <FormSwitch
            control={control}
            name="experimental"
            label={f("basic.experimental")}
            description={f("basic.experimentalHelp")}
          />
        </div>

        <FormTextarea control={control} name="description" label={f("basic.description")} />
        <FormTextarea control={control} name="purpose" label={f("basic.purpose")} />
        <FormTextarea control={control} name="copyright" label={f("basic.copyright")} />
      </TabsContent>

      <TabsContent value="pricing" keepMounted className="space-y-4 pt-4">
        <div className="space-y-1">
          <h3 className="text-sm font-medium">{f("pricing.title")}</h3>
          <p className="text-sm text-muted-foreground">{f("pricing.help")}</p>
        </div>
        <RowList
          rows={propertyGroups.fields}
          addLabel={f("pricing.addGroup")}
          onAdd={() => propertyGroups.append(emptyPropertyGroup())}
          onRemove={propertyGroups.remove}
        >
          {(groupIndex) => <GroupPriceComponents control={control} groupIndex={groupIndex} />}
        </RowList>
      </TabsContent>

      <TabsContent value="instances" keepMounted className="space-y-4 pt-4">
        <div className="space-y-1">
          <h3 className="text-sm font-medium">{f("instances.title")}</h3>
          <p className="text-sm text-muted-foreground">{f("instances.help")}</p>
        </div>
        <RowList
          rows={instances.fields}
          addLabel={f("instances.add")}
          onAdd={() => instances.append(emptyReference())}
          onRemove={instances.remove}
        >
          {(index) => (
            <div className="grid gap-4 sm:grid-cols-2">
              <FormInput control={control} name={`instance.${index}.reference`} label={f("instances.reference")} />
              <FormInput control={control} name={`instance.${index}.display`} label={f("instances.display")} />
            </div>
          )}
        </RowList>
      </TabsContent>

      <TabsContent value="applicability" keepMounted className="space-y-4 pt-4">
        <div className="space-y-1">
          <h3 className="text-sm font-medium">{f("applicability.title")}</h3>
          <p className="text-sm text-muted-foreground">{f("applicability.help")}</p>
        </div>
        <RowList
          rows={applicabilities.fields}
          addLabel={f("applicability.add")}
          onAdd={() => applicabilities.append(emptyApplicability())}
          onRemove={applicabilities.remove}
        >
          {(index) => (
            <div className="space-y-4">
              <FormInput
                control={control}
                name={`applicability.${index}.description`}
                label={f("applicability.description")}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <FormInput
                  control={control}
                  name={`applicability.${index}.language`}
                  label={f("applicability.language")}
                />
                <FormInput
                  control={control}
                  name={`applicability.${index}.expression`}
                  label={f("applicability.expression")}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormInput
                  control={control}
                  name={`applicability.${index}.effectivePeriod.start`}
                  label={f("applicability.start")}
                />
                <FormInput
                  control={control}
                  name={`applicability.${index}.effectivePeriod.end`}
                  label={f("applicability.end")}
                />
              </div>
            </div>
          )}
        </RowList>
      </TabsContent>

      <TabsContent value="identifiers" keepMounted className="space-y-4 pt-4">
        <p className="text-sm text-muted-foreground">{f("identifiers.help")}</p>
        <RowList
          rows={identifiers.fields}
          addLabel={f("identifiers.add")}
          onAdd={() => identifiers.append(emptyIdentifier())}
          onRemove={identifiers.remove}
        >
          {(index) => (
            <IdentifierFields
              control={control}
              base={`identifiers.${index}`}
              resource={RESOURCE}
              element="identifier"
            />
          )}
        </RowList>
      </TabsContent>
    </Tabs>
  );
}
