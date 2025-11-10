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
 * Provides theme state to its subtree and applies the theme's CSS variables and fonts.
 *
 * Synchronizes an optional `initialTheme` into internal state, injects CSS variables into a
 * <style id="tenant-theme-styles"> element in the document (creating/appending it when running in
 * a browser), and attempts to load the theme's heading and body Google fonts for live updates.
 * Exposes `{ theme, setTheme, tenant }` via ThemeContext to children.
 *
 * @param initialTheme - Optional theme to initialize or synchronize the provider's internal theme.
 * @param tenant - Optional tenant object included in the provided context alongside the theme.
 * @param children - React nodes rendered inside the provider.
 * @returns A React element: ThemeContext.Provider wrapping `children` and a style tag containing the theme's CSS variables.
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
  const [theme, setTheme] = useState<TenantThemeSchema>(initialTheme ?? defaultTheme);

  useEffect(() => {
    if (!initialTheme) return;
    // Shallow compare core fields; replace with deep compare if needed.
    const changed =
      initialTheme.id !== theme.id ||
      JSON.stringify({ ...initialTheme, id: undefined }) !==
        JSON.stringify({ ...theme, id: undefined });
    if (changed) setTheme(initialTheme);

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
  }, [theme]);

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