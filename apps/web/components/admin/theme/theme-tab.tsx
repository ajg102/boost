"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { updateTheme } from "app/actions/admin/updateTheme";
import { uploadTenantLogo } from "app/actions/admin/uploadTenantLogo";
import { FontPicker } from "components/font-picker";
import { Alert, AlertDescription, AlertTitle } from "components/ui/alert";
import { Button } from "components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "components/ui/card";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "components/ui/form";
import { Input } from "components/ui/input";
import { Separator } from "components/ui/separator";
import type { FontInfo } from "lib/fonts";
import { QueryProvider } from "lib/react-query/query-provider";
import { defaultTheme } from "lib/theme-config";
import { isErr } from "models/error/utils";
import { TenantThemeSchema, tenantThemeSchema } from "models/theme.zod";
import Image from "next/image";
import { useRouter } from "next/navigation";
import type { ChangeEvent } from "react";
import { useEffect, useRef, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { useAdmin } from "../admin-context";
import { ThemePreview } from "./theme-preview";

const ACCEPTED_MIME_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/svg+xml": "svg",
  "image/webp": "webp",
};
const ACCEPTED_FILE_TYPES = Object.keys(ACCEPTED_MIME_TYPES).join(",");

const ThemeTab = () => {
  const { selectedTenant } = useAdmin();
  const router = useRouter();
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const [logoDataUri, setLogoDataUri] = useState<string | null>(null);
  const [pendingLogoFile, setPendingLogoFile] = useState<File | null>(null);
  const [originalLogoUrl, setOriginalLogoUrl] = useState<string | null>(null);
  const [isSubmitting, startSubmitTransition] = useTransition();

  const form = useForm({
    defaultValues: {
      primaryColor: selectedTenant?.theme.primaryColor ?? defaultTheme.primaryColor,
      primaryForegroundColor:
        selectedTenant?.theme.primaryForegroundColor ?? defaultTheme.primaryForegroundColor,
      secondaryColor: selectedTenant?.theme.secondaryColor ?? defaultTheme.secondaryColor,
      secondaryForegroundColor:
        selectedTenant?.theme.secondaryForegroundColor ?? defaultTheme.secondaryForegroundColor,
      accentColor: selectedTenant?.theme.accentColor ?? defaultTheme.accentColor,
      accentForegroundColor:
        selectedTenant?.theme.accentForegroundColor ?? defaultTheme.accentForegroundColor,
      backgroundColor: selectedTenant?.theme.backgroundColor ?? defaultTheme.backgroundColor,
      backgroundForegroundColor:
        selectedTenant?.theme.backgroundForegroundColor ?? defaultTheme.backgroundForegroundColor,
      borderRadius: selectedTenant?.theme.borderRadius ?? 8,
      headingFont: selectedTenant?.theme.headingFont ?? defaultTheme.headingFont,
      bodyFont: selectedTenant?.theme.bodyFont ?? "",
      logoUrl: selectedTenant?.theme.logoUrl ?? null,
      id: String(selectedTenant?.id ?? ""),
    },
    resolver: zodResolver(tenantThemeSchema),
  });

  useEffect(() => {
    form.reset({
      ...selectedTenant?.theme,
      id: String(selectedTenant?.id ?? ""),
    });
    setLogoDataUri(null);
    setPendingLogoFile(null);
    setOriginalLogoUrl(selectedTenant?.theme.logoUrl ?? null);
  }, [selectedTenant, form]);

  const handleLogoFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Store the file for later upload
    setPendingLogoFile(file);

    // Create data URI for preview
    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUri = reader.result as string;
      setLogoDataUri(dataUri);
    };
    reader.readAsDataURL(file);
  };

  const handleLogoSelectClick = () => {
    logoInputRef.current?.click();
  };

  const onSubmit = async (data: TenantThemeSchema) => {
    startSubmitTransition(async () => {
      let logoUrl = data.logoUrl;

      // Upload logo first if there's a pending file
      // A pending file means the user selected a new file, which is different from what's currently there
      if (pendingLogoFile) {
        const formData = new FormData();
        formData.append("tenantId", selectedTenant?.id ?? "");
        formData.append("file", pendingLogoFile);

        const uploadResult = await uploadTenantLogo(formData);

        if (isErr(uploadResult)) {
          toast.error(uploadResult.error.message, {
            description: `Request ID: ${uploadResult.error.correlationId}`,
            dismissible: true,
          });
          return;
        }

        logoUrl = uploadResult.data.logoUrl;
      }

      // Update theme with the logo URL (either from upload or existing)
      const result = await updateTheme({
        ...data,
        logoUrl,
      });

      if (isErr(result)) {
        toast.error(result.error.message, {
          description: `Request ID: ${result.error.correlationId}`,
          dismissible: true,
        });
      } else {
        toast.success("Theme updated successfully");
        router.refresh();
      }
    });
  };

  if (!selectedTenant)
    return (
      <Alert>
        <AlertTitle>No tenant selected</AlertTitle>
        <AlertDescription>Please select a tenant to configure the theme.</AlertDescription>
      </Alert>
    );
  return (
    <QueryProvider>
      <div className="grid gap-6 lg:grid-cols-2">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <Card>
              <CardHeader>
                <CardTitle>Theme Configuration</CardTitle>
                <CardDescription>
                  Customize colors, fonts, and styling for {selectedTenant.display_name}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid gap-4 md:grid-cols-2 items-start">
                  <FormField
                    control={form.control}
                    name="primaryColor"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Primary Color</FormLabel>
                        <div className="flex gap-2 items-center">
                          <Input
                            {...field}
                            type="color"
                            className="w-16 h-10 p-1"
                            aria-label="Primary color picker"
                          />
                          <FormControl>
                            <Input {...field} placeholder="#000000" inputMode="text" />
                          </FormControl>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="primaryForegroundColor"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Primary Foreground Color</FormLabel>
                        <div className="flex gap-2 items-center">
                          <Input
                            {...field}
                            type="color"
                            className="w-16 h-10 p-1"
                            aria-label="Primary foreground color picker"
                          />
                          <FormControl>
                            <Input {...field} placeholder="#000000" inputMode="text" />
                          </FormControl>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="secondaryColor"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Secondary Color</FormLabel>
                        <div className="flex gap-2 items-center">
                          <Input
                            {...field}
                            type="color"
                            className="w-16 h-10 p-1"
                            aria-label="Secondary color picker"
                          />
                          <FormControl>
                            <Input {...field} placeholder="#000000" inputMode="text" />
                          </FormControl>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="secondaryForegroundColor"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Secondary Foreground Color</FormLabel>
                        <div className="flex gap-2 items-center">
                          <Input
                            {...field}
                            type="color"
                            className="w-16 h-10 p-1"
                            aria-label="Secondary foreground color picker"
                          />
                          <FormControl>
                            <Input {...field} placeholder="#000000" inputMode="text" />
                          </FormControl>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="accentColor"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Accent Color</FormLabel>
                        <div className="flex gap-2 items-center">
                          <Input
                            {...field}
                            type="color"
                            className="w-16 h-10 p-1"
                            aria-label="Accent color picker"
                          />
                          <FormControl>
                            <Input {...field} placeholder="#000000" inputMode="text" />
                          </FormControl>
                        </div>

                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="accentForegroundColor"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Accent Foreground Color</FormLabel>
                        <div className="flex gap-2 items-center">
                          <Input
                            {...field}
                            type="color"
                            className="w-16 h-10 p-1"
                            aria-label="Accent foreground color picker"
                          />
                          <FormControl>
                            <Input {...field} placeholder="#000000" inputMode="text" />
                          </FormControl>
                        </div>

                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="backgroundColor"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Background Color</FormLabel>
                        <div className="flex gap-2 items-center">
                          <Input
                            {...field}
                            type="color"
                            className="w-16 h-10 p-1"
                            aria-label="Background color picker"
                          />
                          <FormControl>
                            <Input {...field} placeholder="#000000" inputMode="text" />
                          </FormControl>
                        </div>

                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="backgroundForegroundColor"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Background Foreground Color</FormLabel>
                        <div className="flex gap-2 items-center">
                          <Input
                            {...field}
                            type="color"
                            className="w-16 h-10 p-1"
                            aria-label="Background foreground color picker"
                          />
                          <FormControl>
                            <Input {...field} placeholder="#000000" inputMode="text" />
                          </FormControl>
                        </div>

                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="borderRadius"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Border Radius (px)</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            onChange={(e) => field.onChange(e.target.valueAsNumber)}
                            type="number"
                            min="0"
                            max="20"
                            inputMode="numeric"
                          />
                        </FormControl>
                        <FormDescription>Valid values are 0-20.</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <Separator />

                <div className="grid gap-4 md:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="headingFont"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Heading Font</FormLabel>
                        <FormControl>
                          <FontPicker
                            {...field}
                            category="all"
                            onSelect={(value: FontInfo) => field.onChange(value.family)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="bodyFont"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Body Font</FormLabel>
                        <FormControl>
                          <FontPicker
                            {...field}
                            category="all"
                            onSelect={(value: FontInfo) => field.onChange(value.family)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <Separator />

                <FormField
                  control={form.control}
                  name="logoUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tenant Logo</FormLabel>
                      <div className="flex items-center gap-4">
                        <div className="relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-xl border bg-muted/40">
                          {logoDataUri ? (
                            <Image
                              src={logoDataUri}
                              alt="Logo preview"
                              fill
                              className="object-contain"
                              sizes="64px"
                            />
                          ) : field.value ? (
                            <Image
                              src={field.value}
                              alt="Tenant logo"
                              fill
                              className="object-contain"
                              sizes="64px"
                            />
                          ) : (
                            <span className="text-sm text-muted-foreground">No logo</span>
                          )}
                        </div>
                        <div className="flex-1 space-y-2">
                          <FormControl>
                            <input
                              ref={logoInputRef}
                              type="file"
                              accept={ACCEPTED_FILE_TYPES}
                              onChange={handleLogoFileChange}
                              className="hidden"
                            />
                          </FormControl>
                          <Button type="button" variant="outline" onClick={handleLogoSelectClick}>
                            Select Logo
                          </Button>
                          <FormDescription>
                            Upload an SVG, PNG, JPEG, or WebP logo. We recommend transparent
                            backgrounds and a minimum size of 160×160px.
                          </FormDescription>
                        </div>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex gap-2">
                  <Button
                    className="flex-1"
                    disabled={!selectedTenant || isSubmitting}
                    type="submit"
                  >
                    {isSubmitting ? "Saving…" : "Save Theme"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      form.reset();
                      setPendingLogoFile(null);
                      setLogoDataUri(null);
                      if (logoInputRef.current) {
                        logoInputRef.current.value = "";
                      }
                    }}
                  >
                    Reset to Default
                  </Button>
                </div>
              </CardContent>
            </Card>
          </form>
        </Form>

        {selectedTenant && (
          <ThemePreview
            theme={{
              ...(form.watch() as TenantThemeSchema),
              logoUrl: logoDataUri || form.watch("logoUrl"),
            }}
          />
        )}
      </div>
    </QueryProvider>
  );
};

export default ThemeTab;
