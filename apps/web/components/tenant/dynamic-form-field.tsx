"use client";

import type { FormField as DbFormField } from "@boost/types";
import { InputMask } from "components/input-mask";
import { Button } from "components/ui/button";
import { Calendar } from "components/ui/calendar";
import { Checkbox } from "components/ui/checkbox";
import {
  FormControl,
  FormItem,
  FormLabel,
  FormMessage,
  FormField as ShadcnFormField,
} from "components/ui/form";
import { Input } from "components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "components/ui/input-group";
import { Label } from "components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "components/ui/popover";
import { RadioGroup, RadioGroupItem } from "components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "components/ui/select";
import { Slider } from "components/ui/slider";
import { Switch } from "components/ui/switch";
import { Textarea } from "components/ui/textarea";
import { format } from "date-fns";
import { cn } from "lib/utils";
import { CalendarIcon, Star } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { useFormContext } from "react-hook-form";

interface FormFieldProps {
  field: DbFormField;
}

/**
 * Render a form field bound to react-hook-form using shadcn UI primitives.
 *
 * Supports multiple field types (text, email, url, phone, textarea, select, multiselect/checkbox,
 * radio, boolean, address, integer/decimal, currency, date, time, datetime, rating, slider, consent/terms)
 * with appropriate controls, validation, and optional "Other" value handling.
 *
 * @param field - Field descriptor containing at minimum: `question_key` (used as the form field name),
 *   `label`, `id`, `type`, and optionally `options`, `placeholder`, `required`, `enable_other`, `locale`,
 *   and numeric constraints like `min`, `max`, and `step`.
 * @returns A JSX element for the field wired to react-hook-form control, validation rules, and the matching shadcn UI control.
 */
export function FormField({ field }: FormFieldProps) {
  const form = useFormContext();
  const { watch, setValue, register } = form;

  const fieldValue = watch(field.question_key);
  const otherValue = watch(`${field.question_key}_other`);

  // Use question_key as the field name
  const fieldName = field.question_key;

  // Initialize showOtherInput based on whether main value is "other" or _other has a value
  const [showOtherInput, setShowOtherInput] = useState(fieldValue === "other" || !!otherValue);

  // Update showOtherInput when fieldValue or otherValue changes
  useEffect(() => {
    setShowOtherInput(fieldValue === "other" || !!otherValue);
  }, [fieldValue, otherValue]);

  // Trigger validation on main field when _other value changes (for select/radio with enable_other)
  useEffect(() => {
    if (
      (field.type === "select" || field.type === "radio") &&
      field.enable_other &&
      fieldValue === "other"
    ) {
      // Trigger validation after a short delay to ensure form state is updated
      const timeoutId = setTimeout(() => {
        form.trigger(fieldName);
      }, 0);
      return () => clearTimeout(timeoutId);
    }
  }, [otherValue, field.type, field.enable_other, fieldValue, fieldName, form]);

  /**
   * Render the appropriate input/control UI for the current form field descriptor.
   *
   * Renders a type-specific React element (text, email, url, phone, textarea, select, multiselect/checkbox,
   * address, integer/decimal, radio, boolean, currency, date, time, datetime, rating, slider, consent/terms).
   * Supports auxiliary controls such as an "Other" specification input where applicable.
   *
   * @returns A React node representing the field's input/control, or `null` if the field type is unrecognized.
   */
  function renderFieldByType() {
    switch (field.type) {
      case "text":
      case "email":
      case "url":
        return (
          <Input
            type={field.type}
            placeholder={field.placeholder || undefined}
            {...register(fieldName, { required: field.required })}
          />
        );

      case "phone":
        return (
          <InputMask
            mask="(999) 999-9999"
            placeholder={field.placeholder || "(555) 555-5555"}
            value={fieldValue || ""}
            onValueChange={(value) =>
              setValue(fieldName, value, {
                shouldDirty: true,
                shouldValidate: true,
                shouldTouch: true,
              })
            }
          />
        );

      case "textarea":
        return (
          <Textarea
            placeholder={field.placeholder || undefined}
            className="min-h-[100px]"
            {...register(fieldName, { required: field.required })}
          />
        );

      case "select":
        return (
          <div className="space-y-2">
            <Select
              value={fieldValue === "other" ? "other" : fieldValue}
              onValueChange={(value) => {
                if (value === "other") {
                  setShowOtherInput(true);
                  setValue(fieldName, "other", {
                    shouldDirty: true,
                    shouldValidate: true,
                    shouldTouch: true,
                  });
                } else {
                  setShowOtherInput(false);
                  setValue(fieldName, value, {
                    shouldDirty: true,
                    shouldValidate: true,
                    shouldTouch: true,
                  });
                  // Clear _other value when selecting a regular option
                  setValue(`${fieldName}_other`, null, {
                    shouldDirty: true,
                    shouldValidate: true,
                    shouldTouch: true,
                  });
                }
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder={field.placeholder || undefined} />
              </SelectTrigger>
              <SelectContent>
                {field.options?.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
                {field.enable_other && (
                  <SelectItem value="other">Other - please specify</SelectItem>
                )}
              </SelectContent>
            </Select>
            {showOtherInput && (
              <Input
                placeholder="Please specify..."
                {...register(`${fieldName}_other`, { required: field.required })}
              />
            )}
          </div>
        );

      case "multiselect":
      case "checkbox":
        return (
          <div className="space-y-3">
            {field.options?.map((option) => (
              <div key={option} className="flex items-center space-x-2">
                <Checkbox
                  id={`${fieldName}-${option}`}
                  checked={Array.isArray(fieldValue) && fieldValue.includes(option)}
                  onCheckedChange={(checked) => {
                    const currentValues = Array.isArray(fieldValue) ? fieldValue : [];
                    // handle indeterminate state
                    if (checked === true) {
                      setValue(fieldName, [...currentValues, option], {
                        shouldDirty: true,
                        shouldValidate: true,
                        shouldTouch: true,
                      });
                    } else {
                      setValue(
                        fieldName,
                        currentValues.filter((v: string) => v !== option),
                        { shouldDirty: true, shouldValidate: true, shouldTouch: true }
                      );
                    }
                  }}
                />
                <Label
                  htmlFor={`${fieldName}-${option}`}
                  className="text-sm font-normal cursor-pointer"
                >
                  {option}
                </Label>
              </div>
            ))}
            {field.enable_other && (
              <>
                <div className="flex items-center gap-2">
                  <Checkbox
                    id={`${fieldName}_other`}
                    checked={showOtherInput}
                    onCheckedChange={(checked) => {
                      setShowOtherInput(!!checked);
                      if (!checked) {
                        setValue(`${fieldName}_other`, null, {
                          shouldDirty: true,
                          shouldValidate: true,
                          shouldTouch: true,
                        });
                      }
                    }}
                  />
                  <Label htmlFor={`${fieldName}_other`} className="cursor-pointer">
                    Other - please specify
                  </Label>
                </div>
                {showOtherInput && (
                  <Input
                    placeholder="Please specify..."
                    {...register(`${fieldName}_other`)}
                    className="bg-background"
                  />
                )}
              </>
            )}
          </div>
        );

      case "address":
        return (
          <div className="space-y-3">
            <Input
              placeholder="Street Address"
              {...register(`${fieldName}.street`, { required: field.required })}
            />
            <Input placeholder="Apt, Suite, etc. (optional)" {...register(`${fieldName}.unit`)} />
            <div className="grid grid-cols-2 gap-3">
              <Input
                placeholder="City"
                {...register(`${fieldName}.city`, { required: field.required })}
              />
              <Input
                placeholder="State/Province"
                {...register(`${fieldName}.state`, { required: field.required })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input
                placeholder="ZIP/Postal Code"
                {...register(`${fieldName}.zip`, { required: field.required })}
              />
              <Input
                placeholder="Country"
                {...register(`${fieldName}.country`, { required: field.required })}
              />
            </div>
          </div>
        );

      case "integer":
      case "decimal":
        return (
          <Input
            type="number"
            step={field.step || (field.type === "integer" ? 1 : 0.01)}
            min={field.min || undefined}
            max={field.max || undefined}
            placeholder={field.placeholder || undefined}
            {...register(fieldName, { required: field.required })}
          />
        );

      case "radio":
        return (
          <div className="space-y-3">
            <RadioGroup
              value={fieldValue === "other" ? "other" : fieldValue}
              onValueChange={(value) => {
                if (value === "other") {
                  setShowOtherInput(true);
                  setValue(fieldName, "other", {
                    shouldDirty: true,
                    shouldValidate: true,
                    shouldTouch: true,
                  });
                } else {
                  setShowOtherInput(false);
                  setValue(fieldName, value, {
                    shouldDirty: true,
                    shouldValidate: true,
                    shouldTouch: true,
                  });
                  // Clear _other value when selecting a regular option
                  setValue(`${fieldName}_other`, null, {
                    shouldDirty: true,
                    shouldValidate: true,
                    shouldTouch: true,
                  });
                }
              }}
            >
              {field.options?.map((option) => (
                <div key={option} className="flex items-center gap-2">
                  <RadioGroupItem value={option} id={`${fieldName}-${option}`} />
                  <Label htmlFor={`${fieldName}-${option}`} className="cursor-pointer">
                    {option}
                  </Label>
                </div>
              ))}
              {field.enable_other && (
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="other" id={`${fieldName}-other`} />
                  <Label htmlFor={`${fieldName}-other`} className="cursor-pointer">
                    Other - please specify
                  </Label>
                </div>
              )}
            </RadioGroup>
            {showOtherInput && (
              <Input
                placeholder="Please specify..."
                {...register(`${fieldName}_other`, { required: field.required })}
              />
            )}
          </div>
        );

      case "boolean":
        return (
          <div className="flex items-center gap-2">
            <Switch
              checked={fieldValue || false}
              onCheckedChange={(checked) =>
                setValue(fieldName, checked, {
                  shouldDirty: true,
                  shouldValidate: true,
                  shouldTouch: true,
                })
              }
            />
            <span className="text-sm text-muted-foreground">{fieldValue ? "Yes" : "No"}</span>
          </div>
        );

      case "currency": {
        const currencySymbol = field.locale === "en-US" ? "$" : "";
        const currencyCode = field.locale === "en-US" ? "USD" : "";
        return (
          <InputGroup>
            <InputGroupAddon>
              <InputGroupText>{currencySymbol}</InputGroupText>
            </InputGroupAddon>
            <InputGroupInput
              type="number"
              step={field.step || 0.01}
              min={0}
              placeholder={field.placeholder || "0.00"}
              {...register(fieldName, { required: field.required })}
            />
            <InputGroupAddon align="inline-end">
              <InputGroupText>{currencyCode}</InputGroupText>
            </InputGroupAddon>
          </InputGroup>
        );
      }

      case "date":
        return (
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-full justify-start text-left font-normal bg-background",
                  !fieldValue && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {fieldValue ? (
                  format(new Date(fieldValue), "PPP")
                ) : (
                  <span>{field.placeholder || "Pick a date"}</span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={fieldValue ? new Date(fieldValue) : undefined}
                onSelect={(date) =>
                  setValue(fieldName, date?.toISOString(), {
                    shouldDirty: true,
                    shouldValidate: true,
                    shouldTouch: true,
                  })
                }
              />
            </PopoverContent>
          </Popover>
        );

      case "time":
        return <Input type="time" {...register(fieldName, { required: field.required })} />;

      case "datetime":
        return (
          <Input type="datetime-local" {...register(fieldName, { required: field.required })} />
        );

      case "rating":
        return (
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((rating) => (
              <button
                key={rating}
                type="button"
                onClick={() =>
                  setValue(fieldName, rating, {
                    shouldDirty: true,
                    shouldValidate: true,
                    shouldTouch: true,
                  })
                }
                className="focus:outline-none focus:ring-2 focus:ring-ring rounded"
              >
                <Star
                  className={cn(
                    "h-8 w-8 transition-colors",
                    fieldValue >= rating
                      ? "fill-primary text-primary"
                      : "text-muted-foreground hover:text-primary"
                  )}
                />
              </button>
            ))}
          </div>
        );

      case "slider":
        return (
          <div className="space-y-4">
            <Slider
              value={[fieldValue || field.min || 0]}
              onValueChange={(value) =>
                setValue(fieldName, value[0], {
                  shouldDirty: true,
                  shouldValidate: true,
                  shouldTouch: true,
                })
              }
              min={field.min || 0}
              max={field.max || 100}
              step={field.step || 1}
              className="w-full"
            />
            <div className="text-center text-sm font-medium">{fieldValue || field.min || 0}</div>
          </div>
        );

      case "consent":
      case "terms":
        return (
          <div className="flex items-start gap-2">
            <Checkbox
              id={fieldName}
              checked={fieldValue || false}
              onCheckedChange={(checked) =>
                setValue(fieldName, checked, {
                  shouldDirty: true,
                  shouldValidate: true,
                  shouldTouch: true,
                })
              }
              className="mt-1"
            />
            <Label htmlFor={fieldName} className="cursor-pointer leading-relaxed">
              {field.label}
              {field.required && <span className="text-destructive ml-1">*</span>}
            </Label>
          </div>
        );

      default:
        return null;
    }
  }

  // Create validation function that has access to current otherValue via closure
  const validateField = useCallback(
    (value: unknown) => {
      if (!field.required) return true;

      // For select/radio with enable_other, if value is "other", check that _other has a value
      if (
        (field.type === "select" || field.type === "radio") &&
        field.enable_other &&
        value === "other"
      ) {
        // Use form.getValues() to get the latest _other value at validation time
        const currentOtherValue = form.getValues(`${fieldName}_other`);
        const otherHasValue =
          currentOtherValue !== undefined &&
          currentOtherValue !== null &&
          currentOtherValue !== "" &&
          String(currentOtherValue).trim().length > 0;
        if (!otherHasValue) {
          return `${field.label} is required`;
        }
        return true;
      }

      if (field.type === "multiselect" || field.type === "checkbox") {
        return (Array.isArray(value) && value.length > 0) || `${field.label} is required`;
      }
      if (field.type === "boolean") {
        return value === true || `${field.label} is required`;
      }
      return true;
    },
    [field.required, field.type, field.enable_other, field.label, fieldName, form]
  );

  return (
    <ShadcnFormField
      control={form.control}
      name={fieldName}
      rules={{
        required: field.required ? `${field.label} is required` : false,
        validate: validateField,
      }}
      render={({ field: formField }) => (
        <FormItem>
          <FormLabel className="text-base font-medium sr-only">
            {field.label}
            {field.required && <span className="text-destructive ml-1">*</span>}
          </FormLabel>
          <FormControl>{renderFieldByType()}</FormControl>

          <FormMessage />
        </FormItem>
      )}
    />
  );
}
