"use client";

import { useState } from "react";
import { GripIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { LauncherApp } from "../../entities/launcher";
import { NavIcon } from "./nav-icon";

/** Icon per known app slug; others get a generic grid icon. */
const APP_ICONS: Record<string, string> = {
  console: "layout-dashboard",
  telemedicine: "stethoscope",
  pharmacy: "pill",
  laboratory: "flask-conical",
};

/** Grid of the applications the user can open (like the Google apps menu), in the top bar. */
export function AppLauncher({ apps }: { apps: readonly LauncherApp[] }) {
  const t = useTranslations("nav.launcher");
  const [open, setOpen] = useState(false);

  const tile = (app: LauncherApp) => (
    <>
      <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <NavIcon name={APP_ICONS[app.slug] ?? "layout-grid"} className="size-5" />
      </span>
      <span className="line-clamp-2 text-center text-xs leading-tight">{app.name}</span>
    </>
  );
  const tileClass =
    "flex flex-col items-center gap-1.5 rounded-lg p-2 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={<Button variant="ghost" size="icon-sm" aria-label={t("label")} />}>
        <GripIcon aria-hidden="true" />
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} className="w-72">
        <p className="px-1 text-xs font-medium text-muted-foreground">{t("label")}</p>
        {apps.length === 0 ? (
          <p className="px-1 py-4 text-center text-sm text-muted-foreground">{t("empty")}</p>
        ) : (
          <ul className="grid grid-cols-3 gap-1">
            {apps.map((app) => (
              <li key={app.id} className="contents">
                {app.external ? (
                  // Another application (the legacy app): a normal link, signed in through the same IAM session.
                  <a href={app.href} rel="noopener" className={tileClass}>
                    {tile(app)}
                  </a>
                ) : (
                  <Link href={app.href} onClick={() => setOpen(false)} className={tileClass}>
                    {tile(app)}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}
