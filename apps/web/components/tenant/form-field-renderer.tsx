"use client";

import type { FormField as DbFormField } from "@boost/types";
import { InputMask } from "components/input-mask";
import { Button } from "components/ui/button";
import { Calendar } from "components/ui/calendar";
import { Checkbox } from "components/ui/checkbox";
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
import { useEffect, useState } from "react";

import { ControllerRenderProps, FieldValues, useFormContext } from "react-hook-form";

interface FormFieldRendererProps {
  field: DbFormField;
  formField: ControllerRenderProps<FieldValues, string>;
}

export function FormFieldRenderer({ field, formField }: FormFieldRendererProps) {
  const form = useFormContext();
  const { register, setValue, watch } = form;

  const fieldName = field.question_key;
  const otherValue = watch(`${fieldName}_other`);

  const [showOtherInput, setShowOtherInput] = useState(formField.value === "other" || !!otherValue);

  useEffect(() => {
    setShowOtherInput(formField.value === "other" || !!otherValue);
  }, [formField.value, otherValue]);

  // Trigger validation on main field when other value changes (for multiselect/checkbox)
  useEffect(() => {
    if ((field.type === "multiselect" || field.type === "checkbox") && field.enable_other) {
      // Use setTimeout to ensure the value has been updated in the form state
      const timeoutId = setTimeout(() => {
        formField.onBlur();
        form.trigger(fieldName);
      }, 0);
      return () => clearTimeout(timeoutId);
    }
  }, [otherValue, field.type, field.enable_other, fieldName, form, formField]);

  switch (field.type) {
    case "text":
    case "email":
    case "url":
      return (
        <Input {...formField} type={field.type} placeholder={field.placeholder || undefined} />
      );

    case "phone":
      return (
        <InputMask
          value={formField.value || ""}
          onValueChange={(value) => {
            formField.onChange(value);
          }}
          onChange={() => {
            formField.onBlur();
          }}
          mask="(999) 999-9999"
          placeholder={field.placeholder || "(555) 555-5555"}
        />
      );

    case "textarea":
      return (
        <Textarea
          {...formField}
          placeholder={field.placeholder || undefined}
          className="min-h-[100px]"
        />
      );

    case "select":
      return (
        <div className="space-y-2">
          <Select
            value={formField.value === "other" ? "other" : formField.value}
            onValueChange={(value) => {
              if (value === "other") {
                setShowOtherInput(true);
                formField.onChange("other");
              } else {
                setShowOtherInput(false);
                formField.onChange(value);
                setValue(`${fieldName}_other`, null, {
                  shouldDirty: true,
                  shouldValidate: true,
                  shouldTouch: true,
                });
              }
              formField.onBlur();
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
              {field.enable_other && <SelectItem value="other">Other - please specify</SelectItem>}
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
                checked={Array.isArray(formField.value) && formField.value.includes(option)}
                onCheckedChange={(checked) => {
                  const currentValues = Array.isArray(formField.value) ? formField.value : [];

                  if (checked === true) {
                    formField.onChange([...currentValues, option]);
                  } else {
                    formField.onChange(currentValues.filter((v: string) => v !== option));
                  }
                  formField.onBlur();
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
                    // Trigger validation on the main field when other checkbox changes
                    setTimeout(() => {
                      formField.onBlur();
                      form.trigger(fieldName);
                    }, 0);
                  }}
                />
                <Label htmlFor={`${fieldName}_other`} className="cursor-pointer">
                  Other - please specify
                </Label>
              </div>
              {showOtherInput && (
                <Input
                  placeholder="Please specify..."
                  {...register(`${fieldName}_other`, {
                    required: field.required && showOtherInput,
                  })}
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
          <div className="space-y-2">
            <Label htmlFor={`${fieldName}.street`}>
              Street Address
              {field.required && <span className="text-destructive ml-1">*</span>}
            </Label>
            <Input
              id={`${fieldName}.street`}
              placeholder="Street Address"
              {...register(`${fieldName}.street`, { required: field.required })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor={`${fieldName}.unit`}>Apt, Suite, etc. (optional)</Label>
            <Input
              id={`${fieldName}.unit`}
              placeholder="Apt, Suite, etc. (optional)"
              {...register(`${fieldName}.unit`)}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor={`${fieldName}.city`}>
                City
                {field.required && <span className="text-destructive ml-1">*</span>}
              </Label>
              <Input
                id={`${fieldName}.city`}
                placeholder="City"
                {...register(`${fieldName}.city`, { required: field.required })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor={`${fieldName}.state`}>
                State/Province
                {field.required && <span className="text-destructive ml-1">*</span>}
              </Label>
              <Input
                id={`${fieldName}.state`}
                placeholder="State/Province"
                {...register(`${fieldName}.state`, {
                  required: field.required,
                })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor={`${fieldName}.zip`}>
                ZIP/Postal Code
                {field.required && <span className="text-destructive ml-1">*</span>}
              </Label>
              <Input
                id={`${fieldName}.zip`}
                placeholder="ZIP/Postal Code"
                {...register(`${fieldName}.zip`, { required: field.required })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor={`${fieldName}.country`}>
                Country
                {field.required && <span className="text-destructive ml-1">*</span>}
              </Label>
              <Input
                id={`${fieldName}.country`}
                placeholder="Country"
                {...register(`${fieldName}.country`, {
                  required: field.required,
                })}
              />
            </div>
          </div>
        </div>
      );

    case "integer":
    case "decimal":
      return (
        <Input
          {...formField}
          type="number"
          step={field.step || (field.type === "integer" ? 1 : 0.01)}
          min={field.min || undefined}
          max={field.max || undefined}
          placeholder={field.placeholder || undefined}
        />
      );

    case "radio":
      return (
        <div className="space-y-3">
          <RadioGroup
            value={formField.value === "other" ? "other" : formField.value}
            onValueChange={(value) => {
              if (value === "other") {
                setShowOtherInput(true);
                formField.onChange("other");
              } else {
                setShowOtherInput(false);
                formField.onChange(value);
                setValue(`${fieldName}_other`, null, {
                  shouldDirty: true,
                  shouldValidate: true,
                  shouldTouch: true,
                });
              }
              formField.onBlur();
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
            checked={formField.value || false}
            onCheckedChange={(checked) => {
              formField.onChange(checked);
              formField.onBlur();
            }}
          />
          <span className="text-sm text-muted-foreground">{formField.value ? "Yes" : "No"}</span>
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
            {...formField}
            type="number"
            step={field.step || 0.01}
            min={0}
            placeholder={field.placeholder || "0.00"}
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
                !formField.value && "text-muted-foreground"
              )}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {formField.value ? (
                format(new Date(formField.value), "PPP")
              ) : (
                <span>{field.placeholder || "Pick a date"}</span>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0">
            <Calendar
              mode="single"
              selected={formField.value ? new Date(formField.value as string) : undefined}
              onSelect={(date) => formField.onChange(date?.toISOString())}
            />
          </PopoverContent>
        </Popover>
      );

    case "time":
      return <Input {...formField} type="time" />;

    case "datetime":
      return <Input {...formField} type="datetime-local" />;

    case "rating":
      return (
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((rating) => (
            <button
              key={rating}
              type="button"
              onClick={() => {
                formField.onChange(rating);
                formField.onBlur();
              }}
              onBlur={formField.onBlur}
              className="focus:outline-none focus:ring-2 focus:ring-ring rounded"
            >
              <Star
                className={cn(
                  "h-8 w-8 transition-colors",
                  (formField.value || 0) >= rating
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
            value={[formField.value || field.min || 0]}
            onValueChange={(value) => {
              formField.onChange(value[0]);
            }}
            onValueCommit={() => {
              formField.onBlur();
            }}
            min={field.min || 0}
            max={field.max || 100}
            step={field.step || 1}
            className="w-full"
          />
          <div className="text-center text-sm font-medium">{formField.value || field.min || 0}</div>
        </div>
      );

    case "consent":
    case "terms":
      return (
        <div className="flex items-start gap-2">
          <Checkbox
            id={fieldName}
            checked={formField.value || false}
            onCheckedChange={(checked) => {
              formField.onChange(checked);
              formField.onBlur();
            }}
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
