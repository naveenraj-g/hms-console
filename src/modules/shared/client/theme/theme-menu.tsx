"use client";

import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ACCENTS, isAccentId } from "@/modules/shared/entities/theme/accents";
import { useAppearance, type Mode } from "./use-appearance";

/** Header menu: light / dark / system, and the accent colour. */
export function ThemeMenu() {
  const t = useTranslations("appearance");
  const { mode, setMode, accent, setAccent } = useAppearance();

  const modes = [
    { value: "light", label: t("menu.light"), icon: SunIcon },
    { value: "dark", label: t("menu.dark"), icon: MoonIcon },
    { value: "system", label: t("menu.system"), icon: MonitorIcon },
  ] as const;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" size="icon" aria-label={t("menu.trigger")} />}>
        {/* Icon swap is pure CSS (the `dark` class), so there is no hydration mismatch. */}
        <SunIcon className="scale-100 rotate-0 transition-all dark:scale-0 dark:-rotate-90" />
        <MoonIcon className="absolute scale-0 rotate-90 transition-all dark:scale-100 dark:rotate-0" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="min-w-52">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t("menu.mode")}</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={mode ?? ""} onValueChange={(value) => setMode(value as Mode)}>
            {modes.map(({ value, label, icon: Icon }) => (
              <DropdownMenuRadioItem key={value} value={value}>
                <Icon />
                {label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        <DropdownMenuGroup>
          <DropdownMenuLabel>{t("menu.accent")}</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={accent}
            onValueChange={(value) => {
              if (isAccentId(value)) setAccent(value);
            }}
          >
            {ACCENTS.map(({ id, swatch }) => (
              <DropdownMenuRadioItem key={id} value={id}>
                <span aria-hidden="true" className="size-3 rounded-full" style={{ backgroundColor: swatch }} />
                {t(`accents.${id}`)}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
