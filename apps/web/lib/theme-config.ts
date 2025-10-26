import type { Tenant, TenantBrand } from "@boost/types";
import { TenantThemeSchema } from "models/theme.zod";

// Default theme configuration
export const defaultTheme: TenantThemeSchema = {
  id: "default",
  logoUrl: null,
  primaryColor: "#193657",
  primaryForegroundColor: "#fbfbf9",
  secondaryColor: "#4b586c",
  secondaryForegroundColor: "#fbfbf9",
  accentColor: "#e3d8c4",
  accentForegroundColor: "#2a2d32",
  backgroundColor: "#f6f4ee",
  backgroundForegroundColor: "#2a2d32",
  headingFont: "Poppins",
  bodyFont: "Poppins",
  borderRadius: 8,
};

export const tenantToTheme = (tenant: Tenant, brand: TenantBrand | null): TenantThemeSchema => {
  const themeJson = (brand?.theme_json as Record<string, unknown>) || {};
  const themeClone = { ...defaultTheme };
  const isValidColor = (v: unknown): v is string =>
    typeof v === "string" && /^(#|rgb\(|hsl\(|oklch\(|lab\(|lch\()/i.test(v);
  const pickColor = (v: unknown, fallback: string): string =>
    isValidColor(v) ? (v as string) : fallback;
  const sanitizeCssString = (v: unknown): string | undefined =>
    typeof v === "string" ? v.replace(/[;"{}]/g, "").trim() || undefined : undefined;
  const toNumber = (v: unknown): number | undefined => {
    const n = typeof v === "number" ? v : Number(v);
    return Number.isFinite(n) && n >= 0 && n <= 32 ? n : undefined;
  };
  const themePartial: Partial<TenantThemeSchema> = {
    id: tenant.id,
    logoUrl: brand?.logo_url,
    primaryColor: pickColor(themeJson["primaryColor"], themeClone.primaryColor),
    primaryForegroundColor: pickColor(
      themeJson["primaryForegroundColor"],
      themeClone.primaryForegroundColor
    ),
    secondaryColor: pickColor(themeJson["secondaryColor"], themeClone.secondaryColor),
    secondaryForegroundColor: pickColor(
      themeJson["secondaryForegroundColor"],
      themeClone.secondaryForegroundColor
    ),
    accentColor: pickColor(themeJson["accentColor"], themeClone.accentColor),
    accentForegroundColor: pickColor(
      themeJson["accentForegroundColor"],
      themeClone.accentForegroundColor
    ),
    backgroundColor: pickColor(themeJson["backgroundColor"], themeClone.backgroundColor),
    backgroundForegroundColor: pickColor(
      themeJson["backgroundForegroundColor"],
      themeClone.backgroundForegroundColor
    ),
    headingFont: sanitizeCssString(themeJson["headingFont"]) ?? themeClone.headingFont,
    bodyFont: sanitizeCssString(themeJson["bodyFont"]) ?? themeClone.bodyFont,
    borderRadius: toNumber(themeJson["borderRadius"]) ?? themeClone.borderRadius,
  };
  const definedEntries = Object.entries(themePartial).filter(([, v]) => v !== undefined);
  return { ...themeClone, ...(Object.fromEntries(definedEntries) as Partial<TenantThemeSchema>) };
};

/**
 * Builds a CSS :root block containing custom properties derived from a TenantTheme.
 *
 * The returned string defines CSS custom properties for colors, radius (in px),
 * and font-family/font identifiers based on the provided theme.
 *
 * @param theme - TenantTheme whose values are used to populate the CSS variables
 * @returns A string with a `:root` CSS block setting theme-specific custom properties
 */
export function generateCSSVariables(theme: TenantThemeSchema): string {
  return `
      :root {
        --primary: ${theme.primaryColor};
        --primary-foreground: ${theme.primaryForegroundColor};
        --secondary: ${theme.secondaryColor};
        --secondary-foreground: ${theme.secondaryForegroundColor};
        --accent: ${theme.accentColor};
        --accent-foreground: ${theme.accentForegroundColor};
        --background: ${theme.backgroundColor};
        --foreground: ${theme.backgroundForegroundColor};
        --radius: ${theme.borderRadius}px;
        --headingFont: ${theme.headingFont};
        --bodyFont: ${theme.bodyFont};
        --font-heading: ${theme.headingFont};
        --font-body: ${theme.bodyFont};
        --font-sans: ${theme.headingFont};
        --font-serif: ${theme.bodyFont};
        --font-mono: ${theme.bodyFont};
      }
    `;
}
