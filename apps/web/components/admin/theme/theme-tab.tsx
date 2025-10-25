"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { updateTheme } from "app/actions/admin/updateTheme";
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
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { useAdmin } from "../admin-context";
import { ThemePreview } from "./theme-preview";

const ThemeTab = () => {
  const { selectedTenant } = useAdmin();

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
      id: selectedTenant?.id ?? "",
    },
    resolver: zodResolver(tenantThemeSchema),
  });

  useEffect(() => {
    form.reset({
      ...selectedTenant?.theme,
      id: selectedTenant?.id ?? "",
    });
  }, [selectedTenant, form]);

  const onSubmit = async (data: TenantThemeSchema) => {
    const result = await updateTheme(data);
    if (isErr(result)) {
      toast.error(result.error.message, {
        description: `Request ID: ${result.error.correlationId}`,
        dismissible: true,
      });
    } else {
      toast.success("Theme updated successfully");
    }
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

                <div className="flex gap-2">
                  <Button className="flex-1" disabled={!selectedTenant} type="submit">
                    Save Theme
                  </Button>
                  <Button type="button" variant="outline" onClick={() => form.reset()}>
                    Reset to Default
                  </Button>
                </div>
              </CardContent>
            </Card>
          </form>
        </Form>

        {selectedTenant && <ThemePreview theme={form.watch() as TenantThemeSchema} />}
      </div>
    </QueryProvider>
  );
};

export default ThemeTab;
