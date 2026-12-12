"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";

/** Dark by default; "system" follows the OS. The theme is global: never put a `dark` class on a page. */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider attribute="class" defaultTheme="dark" enableSystem disableTransitionOnChange>
      {children}
    </NextThemesProvider>
  );
}
