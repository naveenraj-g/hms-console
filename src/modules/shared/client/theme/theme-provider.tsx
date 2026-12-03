"use client";

import type { ComponentProps } from "react";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import { DEFAULT_MODE, MODE_STORAGE_KEY } from "@/modules/shared/entities/theme/accents";

/**
 * Light / dark / system, via the `dark` class on <html> (what shadcn components expect).
 * Default is light; "system" is available in the menu. See https://ui.shadcn.com/docs/dark-mode/next
 */
export function ThemeProvider({ children, ...props }: ComponentProps<typeof NextThemesProvider>) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme={DEFAULT_MODE}
      enableSystem
      disableTransitionOnChange
      storageKey={MODE_STORAGE_KEY}
      {...props}
    >
      {children}
    </NextThemesProvider>
  );
}
