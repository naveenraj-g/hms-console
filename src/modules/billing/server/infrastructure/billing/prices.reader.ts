import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import type { OrderPrice } from "../../../entities/billing";
import { findActivityDefinitions, findChargeDefinitions, findMedicineChargeDefinitions } from "./billing.documents";
import { basePrice, medicinePrice } from "./billing.mapper";

/**
 * The price of each test, by the test's LOINC code: the code finds the test's ActivityDefinition (identifier
 * `http://loinc.org|<code>`), and the price definition that points at it (`ChargeItemDefinition.instance`) holds the amount.
 * Two requests for any number of tests. A test with no definition, or no usable price, maps to null.
 */
export async function readPrices(gateway: GraphQLClient, actor: Actor, codes: string[]): Promise<Map<string, OrderPrice | null>> {
  const unique = [...new Set(codes)];
  const prices = new Map<string, OrderPrice | null>(unique.map((code) => [code, null]));
  if (unique.length === 0) return prices;

  const activities = await gateway.execute(findActivityDefinitions(unique), actor);
  const activityOf = unique.map((_, index) => activities[`a${index}`]?.activityDefinitions[0]?.id ?? null);
  const wanted = [...new Set(activityOf.filter((id): id is string => id !== null))];
  if (wanted.length === 0) return prices;

  const definitions = await gateway.execute(findChargeDefinitions(wanted), actor);
  const byActivity = new Map(wanted.map((id, index) => [id, definitions[`a${index}`]?.chargeItemDefinitions[0]]));
  unique.forEach((code, index) => {
    const activityId = activityOf[index];
    if (activityId) prices.set(code, basePrice(byActivity.get(activityId)));
  });
  return prices;
}

/**
 * The price of ONE unit of each medicine, by the medicine's code: the clinic's price file for a medicine carries the medicine's
 * code (`<system>|<code>`) as an identifier, so one request with a search per code finds them all. The key of the map is
 * `<system>|<code>`; a medicine with no price file, or no usable price, maps to null.
 */
export async function readMedicinePrices(gateway: GraphQLClient, actor: Actor, codings: { system: string; code: string }[]): Promise<Map<string, (OrderPrice & { unit: string }) | null>> {
  const unique = [...new Map(codings.map((coding) => [`${coding.system}|${coding.code}`, coding])).values()];
  const prices = new Map<string, (OrderPrice & { unit: string }) | null>(unique.map((coding) => [`${coding.system}|${coding.code}`, null]));
  if (unique.length === 0) return prices;
  const found = await gateway.execute(findMedicineChargeDefinitions(unique), actor);
  unique.forEach((coding, index) => prices.set(`${coding.system}|${coding.code}`, medicinePrice(found[`a${index}`]?.chargeItemDefinitions[0])));
  return prices;
}
