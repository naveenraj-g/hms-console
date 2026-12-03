"use client";

import { useLocale, useTranslations } from "next-intl";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { usePathname, useRouter } from "@/i18n/navigation";
import { localeNames } from "@/i18n/locales";
import { routing } from "@/i18n/routing";

type Locale = (typeof routing.locales)[number];

const items = routing.locales.map((locale) => ({ value: locale, label: localeNames[locale] }));

/** Language picker. Always shown, so adding a language is only a routing.ts + messages change. */
export function LocaleSwitcher({ className }: { className?: string }) {
  const t = useTranslations("common.language");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  function onChange(next: string | null) {
    if (!next || next === locale) return;
    // Read the query at click time (useSearchParams would need a Suspense boundary here).
    const query = Object.fromEntries(new URLSearchParams(window.location.search));
    router.replace({ pathname, query }, { locale: next as Locale });
  }

  return (
    <Select items={items} value={locale} onValueChange={onChange}>
      <SelectTrigger size="sm" aria-label={t("label")} className={className}>
        {/* Compact in the bar ("EN"); the full name is shown in the list. */}
        <SelectValue>{(value: string) => value.toUpperCase()}</SelectValue>
      </SelectTrigger>
      <SelectContent align="end">
        <SelectGroup>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              <span className="font-medium">{item.value.toUpperCase()}</span>
              <span className="text-muted-foreground">{item.label}</span>
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
