import { z } from "zod";

export const tenantThemeSchema = z.object({
  id: z.string(),
  primaryColor: z.string().regex(/^#([0-9a-fA-F]{6})$/),
  primaryForegroundColor: z.string().regex(/^#([0-9a-fA-F]{6})$/),
  secondaryColor: z.string().regex(/^#([0-9a-fA-F]{6})$/),
  secondaryForegroundColor: z.string().regex(/^#([0-9a-fA-F]{6})$/),
  accentColor: z.string().regex(/^#([0-9a-fA-F]{6})$/),
  accentForegroundColor: z.string().regex(/^#([0-9a-fA-F]{6})$/),
  backgroundColor: z.string().regex(/^#([0-9a-fA-F]{6})$/),
  backgroundForegroundColor: z.string().regex(/^#([0-9a-fA-F]{6})$/),
  borderRadius: z.number().int().min(0).max(20),
  headingFont: z.string(),
  bodyFont: z.string(),
  logoUrl: z
    .union([
      z.string().url(),
      z
        .string()
        .regex(/^\/[A-Za-z0-9._~\-/]+(?:\?[A-Za-z0-9._~\-=&%]*)?$/),
    ])
    .nullable(),
});

export type TenantThemeSchema = z.infer<typeof tenantThemeSchema>;
