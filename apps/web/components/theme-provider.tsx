"use client";

import type React from "react";

import type { Tenant } from "@boost/types";
import { extractFontFamily, getDefaultWeights } from "lib/fonts";
import { defaultTheme, generateCSSVariables } from "lib/theme-config";
import { TenantThemeSchema } from "models/theme.zod";
import { createContext, useContext, useEffect, useLayoutEffect, useState } from "react";
import { loadGoogleFont } from "services/google-fonts/fetchGoogleFonts";

interface ThemeContextType {
  theme: TenantThemeSchema;
  tenant?: Tenant;
  setTheme: (theme: TenantThemeSchema) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

/**
 * Client-side React provider that applies and manages a TenantTheme for its subtree.
 *
 * Synchronizes an optional `initialTheme` into local state, writes theme CSS variables into a
 * <style id="tenant-theme-styles"> element in document.head (creating/appending it if missing),
 * and attempts to load heading/body Google fonts for live updates. While the provider is
 * initializing or updating theme assets it renders a full-screen loading spinner; once ready it
 * exposes `{ theme, setTheme }` via ThemeContext to children.
 *
 * Notes:
 * - Intended for browser environments (uses `document`/`document.head`).
 * - Ensures the tenant style element is appended last to preserve override precedence when nested.
 *
 * @param initialTheme - Optional theme value used to initialize/synchronize the provider's theme.
 * @returns A React element: either a full-screen loading UI while initializing, or a ThemeContext.Provider wrapping `children`.
 */
export function ThemeProvider({
  children,
  initialTheme,
  tenant,
}: {
  children: React.ReactNode;
  initialTheme?: TenantThemeSchema;
  tenant?: Tenant;
}) {
  const [theme, setTheme] = useState<TenantThemeSchema>(defaultTheme);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!initialTheme) return;
    // Shallow compare core fields; replace with deep compare if needed.
    const changed =
      initialTheme.id !== theme.id ||
      JSON.stringify({ ...initialTheme, id: undefined }) !==
        JSON.stringify({ ...theme, id: undefined });
    if (changed) setTheme(initialTheme);
    setIsLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTheme]);

  useLayoutEffect(() => {
    if (typeof window === "undefined") return;
    // Load heading/body fonts for live updates
    try {
      const families = [theme.headingFont, theme.bodyFont]
        .map((v) => extractFontFamily(v))
        .filter(Boolean) as string[];
      const unique = Array.from(new Set(families));
      const weights = getDefaultWeights(["400", "500", "600", "700"]);
      unique.forEach((family) => loadGoogleFont(family, weights));
    } catch (e) {
      console.warn("ThemeProvider: failed to load heading/body fonts", e);
    }

    // Update the style element with new theme variables
    const styleElement = document.getElementById("tenant-theme-styles");
    if (styleElement) {
      styleElement.innerHTML = generateCSSVariables(theme);
    }

    setIsLoading(false);
  }, [theme]);

  if (!theme || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <ThemeContext.Provider value={{ theme, setTheme, tenant }}>
      <style
        id="tenant-theme-styles"
        dangerouslySetInnerHTML={{ __html: generateCSSVariables(theme) }}
      />
      {children}
    </ThemeContext.Provider>
  );
}

/**
 * React hook that returns the current theme and a setter from ThemeContext.
 *
 * Throws an Error if called outside of a ThemeProvider.
 *
 * @returns An object with `theme` (the current TenantTheme) and `setTheme` (function to update the theme).
 */
export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
