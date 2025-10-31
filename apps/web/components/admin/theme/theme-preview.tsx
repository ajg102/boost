"use client";

import type React from "react";

import { Alert, AlertDescription, AlertTitle } from "components/ui/alert";
import { Badge } from "components/ui/badge";
import { Button } from "components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "components/ui/card";
import { Input } from "components/ui/input";
import { Separator } from "components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "components/ui/tabs";
import { extractFontFamily, getDefaultWeights } from "lib/fonts";
import { TrendingUpIcon } from "lucide-react";
import { TenantThemeSchema } from "models/theme.zod";
import Image from "next/image";
import { useEffect, useMemo } from "react";
import { loadGoogleFont } from "services/google-fonts/fetchGoogleFonts";

interface ThemePreviewProps {
  theme: TenantThemeSchema;
}

/**
 * Render a live preview demonstrating how a tenant theme affects colors, typography, radii, and common UI elements.
 *
 * The component maps the provided theme's values to CSS custom properties, attempts to load any referenced
 * Google font families, and displays a sample UI (banner, headings, buttons, badges, tabs, cards, alert, and a form)
 * that reflects those theme values. Failures to load fonts are caught and logged to the console.
 *
 * @param theme - Theme values (colors, fonts, border radius, etc.) conforming to TenantThemeSchema used to populate the preview.
 * @returns A React element that displays the themed live preview UI.
 */
export function ThemePreview({ theme }: ThemePreviewProps) {
  const families = useMemo(() => {
    const header = extractFontFamily(theme.headingFont);
    const body = extractFontFamily(theme.bodyFont);
    return Array.from(new Set([header, body].filter(Boolean))) as string[];
  }, [theme.headingFont, theme.bodyFont]);

  useEffect(() => {
    try {
      const weights = getDefaultWeights(["400", "500", "600", "700"]);
      families.forEach((family) => loadGoogleFont(family, weights));
    } catch (e) {
      console.warn("ThemePreview: failed to load fonts", e);
    }
  }, [families]);

  // Map tenant theme directly to the standard CSS variables our shadcn/tailwind styles consume.
  const themeVars = {
    "--primary": theme.primaryColor,
    "--primary-foreground": theme.primaryForegroundColor,
    "--secondary": theme.secondaryColor,
    "--secondary-foreground": theme.secondaryForegroundColor,
    "--accent": theme.accentColor,
    "--accent-foreground": theme.accentForegroundColor,
    "--background": theme.backgroundColor,
    "--foreground": theme.backgroundForegroundColor,
    "--radius": `${theme.borderRadius}px`,
    "--headingFont": theme.headingFont,
    "--bodyFont": theme.bodyFont,
    "--font-heading": theme.headingFont,
    "--font-body": theme.bodyFont,
    "--font-sans": theme.headingFont,
    "--font-serif": theme.bodyFont,
    "--font-mono": theme.bodyFont,
  } as React.CSSProperties;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Live Preview</CardTitle>
        <CardDescription>See how your theme will look to users</CardDescription>
      </CardHeader>
      <CardContent>
        <div
          className="border rounded-[var(--radius)] overflow-hidden space-y-0 bg-background text-foreground"
          style={themeVars}
        >
          {/* Top banner */}
          <div className="flex items-center justify-between w-full h-24 p-6 bg-primary text-primary-foreground rounded-t-[inherit]">
            <div className="flex items-center gap-2">
              {theme.logoUrl ? (
                <Image src={theme.logoUrl} alt="Tenant Logo" width={32} height={32} />
              ) : (
                <TrendingUpIcon className="h-8 w-8" />
              )}
              <h1 className="text-2xl font-bold font-heading">Boost Theme Builder</h1>
            </div>
            <div className="hidden md:flex items-center gap-2">
              <Badge className="rounded-[var(--radius)]">Primary</Badge>
              <Badge variant="secondary" className="rounded-[var(--radius)]">
                Secondary
              </Badge>
              <span className="inline-flex items-center rounded-[var(--radius)] bg-accent text-accent-foreground px-2 py-0.5 text-xs font-medium">
                Accent
              </span>
            </div>
          </div>

          <div className="p-6 space-y-6">
            {/* Headings & copy pick up fonts via globals.css */}
            <div className="space-y-2">
              <h2 className="text-2xl font-bold tracking-tight font-heading">Your Brand</h2>
              <p className="text-sm text-muted-foreground font-body">
                Welcome to our entrepreneurial support platform. We help startups and growing
                businesses achieve their goals through mentorship, funding, and resources.
              </p>
            </div>

            <Separator />

            {/* Buttons showcase */}
            <div className="flex flex-wrap items-center gap-2">
              <Button className="rounded-[var(--radius)] font-heading">Primary</Button>
              <Button variant="secondary" className="rounded-[var(--radius)] font-heading">
                Secondary
              </Button>
              <Button variant="outline" className="rounded-[var(--radius)] font-heading">
                Outline
              </Button>
              <Button variant="ghost" className="rounded-[var(--radius)] font-heading">
                Ghost
              </Button>
              <Button variant="link" className="font-heading">
                Link
              </Button>
            </div>

            {/* Badges showcase */}
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="rounded-[var(--radius)] font-heading">Featured</Badge>
              <Badge variant="secondary" className="rounded-[var(--radius)] font-heading">
                Beta
              </Badge>
              <Badge variant="outline" className="rounded-[var(--radius)] font-heading">
                Outline
              </Badge>
            </div>

            <Tabs defaultValue="overview" className="w-full">
              <TabsList>
                <TabsTrigger value="overview" className="font-heading">
                  Overview
                </TabsTrigger>
                <TabsTrigger value="form" className="font-heading">
                  Form
                </TabsTrigger>
              </TabsList>
              <TabsContent value="overview" className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <Card className="rounded-[var(--radius)]">
                    <CardHeader>
                      <CardTitle>Programs</CardTitle>
                      <CardDescription>What you might offer</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div className="flex flex-wrap gap-2">
                        <Badge variant="outline" className="rounded-[var(--radius)]">
                          Sample Program
                        </Badge>
                        <Badge variant="outline" className="rounded-[var(--radius)]">
                          Example
                        </Badge>
                        <Badge variant="outline" className="rounded-[var(--radius)]">
                          How does your business work?
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="rounded-[var(--radius)]">
                    <CardHeader>
                      <CardTitle>Status</CardTitle>
                      <CardDescription>Alert and feedback styles</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <Alert>
                        <AlertTitle>Heads up</AlertTitle>
                        <AlertDescription>
                          Here’s a neutral alert using foreground on card.
                        </AlertDescription>
                      </Alert>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
              <TabsContent value="form" className="space-y-4">
                <Card className="rounded-[var(--radius)]">
                  <CardHeader>
                    <CardTitle>Get Started</CardTitle>
                    <CardDescription>Simple form elements</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid gap-2">
                      <Input placeholder="Your Name" className="rounded-[var(--radius)]" />
                      <Input placeholder="Email Address" className="rounded-[var(--radius)]" />
                    </div>
                    <div className="flex items-center gap-2">
                      <Button className="rounded-[var(--radius)]">Apply Now</Button>
                      <Button variant="secondary" className="rounded-[var(--radius)]">
                        Save Draft
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
