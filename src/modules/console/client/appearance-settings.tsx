"use client";

import { MonitorIcon, MoonIcon, RotateCcwIcon, SunIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress, ProgressLabel, ProgressValue } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { ACCENTS, isAccentId } from "@/modules/shared/entities/theme/accents";
import { useAppearance, type Mode } from "@/modules/shared/client/theme/use-appearance";

/** Appearance page body: mode, accent colour, a live preview built from the real components, reset. */
export function AppearanceSettings() {
  const t = useTranslations("appearance");
  const { mode, setMode, accent, setAccent, reset } = useAppearance();

  const modes = [
    { value: "light", label: t("menu.light"), icon: SunIcon },
    { value: "dark", label: t("menu.dark"), icon: MoonIcon },
    { value: "system", label: t("menu.system"), icon: MonitorIcon },
  ] as const;

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>{t("page.modeTitle")}</CardTitle>
          <CardDescription>{t("page.modeText")}</CardDescription>
        </CardHeader>
        <CardContent>
          <ToggleGroup
            variant="outline"
            value={mode ? [mode] : []}
            // Clicking the active option would deselect it; ignore that so one is always chosen.
            onValueChange={(value) => value[0] && setMode(value[0] as Mode)}
            aria-label={t("page.modeTitle")}
          >
            {modes.map(({ value, label, icon: Icon }) => (
              <ToggleGroupItem key={value} value={value}>
                <Icon data-icon="inline-start" />
                {label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("page.accentTitle")}</CardTitle>
          <CardDescription>{t("page.accentText")}</CardDescription>
        </CardHeader>
        <CardContent>
          <ToggleGroup
            variant="outline"
            value={[accent]}
            onValueChange={(value) => value[0] && isAccentId(value[0]) && setAccent(value[0])}
            aria-label={t("page.accentTitle")}
            className="flex-wrap"
          >
            {ACCENTS.map(({ id, swatch }) => (
              <ToggleGroupItem key={id} value={id}>
                <span aria-hidden="true" className="size-3 rounded-full" style={{ backgroundColor: swatch }} />
                {t(`accents.${id}`)}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("page.previewTitle")}</CardTitle>
          <CardDescription>{t("page.previewText")}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-3">
            <Button>{t("preview.primary")}</Button>
            <Button variant="secondary">{t("preview.secondary")}</Button>
            <Button variant="outline">{t("preview.outline")}</Button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge>{t("preview.active")}</Badge>
            <Badge variant="secondary">{t("preview.draft")}</Badge>
            <Badge variant="outline">{t("preview.draft")}</Badge>
          </div>
          <Progress value={67}>
            <ProgressLabel>{t("preview.progress")}</ProgressLabel>
            <ProgressValue />
          </Progress>
        </CardContent>
      </Card>

      <Separator />

      <div className="flex items-center justify-between gap-4">
        <div className="flex flex-col gap-0.5">
          <p className="text-sm font-medium">{t("page.resetTitle")}</p>
          <p className="text-sm text-muted-foreground">{t("page.resetText")}</p>
        </div>
        <Button variant="outline" onClick={reset}>
          <RotateCcwIcon data-icon="inline-start" />
          {t("page.reset")}
        </Button>
      </div>
    </div>
  );
}
