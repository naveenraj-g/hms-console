import type { useTranslations } from "next-intl";

/** The translated name of a chosen option (`lifestyle.choices.<value>`); a value this app does not know is shown as it is. */
export const lifestyleChoiceLabel = (t: ReturnType<typeof useTranslations<"lifestyle">>, value: string): string => {
  const key = `choices.${value}` as "choices.never";
  return t.has(key) ? t(key) : value;
};
