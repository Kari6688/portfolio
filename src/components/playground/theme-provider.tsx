"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";

/**
 * Dark by default; "system" follows the OS. The theme is global to the
 * playground: never put a `dark` class or attribute on a page.
 *
 * It sets `data-pg-theme` on <html> rather than a `dark` class, and keeps
 * its own storage key, so it can never collide with the rest of the site.
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider
      attribute="data-pg-theme"
      storageKey="playground-theme"
      defaultTheme="dark"
      enableSystem
      disableTransitionOnChange
    >
      {children}
    </NextThemesProvider>
  );
}
