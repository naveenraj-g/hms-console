import type { useTranslations } from "next-intl";

/** The translated name of a chosen option (`vitals.choices.<value>`); a value this app does not know is shown as it is. */
export const choiceLabel = (t: ReturnType<typeof useTranslations<"vitals">>, value: string): string => {
  const key = `choices.${value}` as "choices.lt2";
  return t.has(key) ? t(key) : value;
};
