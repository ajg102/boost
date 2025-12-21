"use client";

import type { FormField as DbFormField } from "@boost/types";
import { FormField } from "components/tenant/dynamic-form-field";
import { Button } from "components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "components/ui/card";
import { formatDisplayValue } from "lib/forms/format-display-value";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useMemo } from "react";
import { useFormContext } from "react-hook-form";

interface QuestionnaireStepProps {
  field: DbFormField;
  onNext: () => Promise<void>;
  onPrevious: () => void;
  /** Optional: persist without navigating */
  onSave?: () => void;
  /** Called when the final step is completed */
  onComplete?: () => void;
  /** Disable controls while API is in flight */
  isSubmitting?: boolean;
  canGoPrevious: boolean;
  isLastStep: boolean;
  /** Error message to display */
  error?: string | null;
  /** Whether this is the summary step */
  isSummaryStep?: boolean;
  /** All form fields for summary display */
  allFields?: DbFormField[];
  /** Callback invoked when a field is clicked in the summary step. */
  goToField: (index: number) => void;
}

/**
 * Renders a single questionnaire step or a summary review step with navigation controls.
 *
 * @param field - Field configuration; prefers `field.question_key` for form binding and falls back to `field.id`.
 * @param onNext - Called after the active field validates to advance to the next step.
 * @param onPrevious - Called when the Previous action is invoked.
 * @param onComplete - Called when the user submits the summary/review step.
 * @param isSubmitting - When true, disables navigation controls and indicates a busy state.
 * @param canGoPrevious - Controls whether the Previous action is enabled.
 * @param isSummaryStep - When true, renders the summary/review UI using `allFields`.
 * @param allFields - List of all form fields used to populate the summary view.
 * @param goToField - Called with a field index when a summary item is clicked to navigate to that field.
 * @returns A React element representing the configured questionnaire step or the summary review.
 */
export function QuestionnaireStep({
  field,
  onNext,
  onPrevious,
  onComplete,
  isSubmitting = false,
  canGoPrevious,
  isSummaryStep = false,
  allFields = [],
  goToField,
}: QuestionnaireStepProps) {
  const form = useFormContext();

  const value = form.watch(field.question_key);
  const otherValue = form.watch(`${field.question_key}_other`);
  const fieldError = form.formState.errors[field.question_key];

  const hasValue = useMemo(() => {
    // For select/radio fields with enable_other, check both main value and _other value
    if ((field.type === "select" || field.type === "radio") && field.enable_other) {
      // Main field has value if it's a non-empty string (not undefined, null, or empty string)
      const mainHasValue =
        value !== undefined && value !== null && value !== "" && String(value).trim().length > 0;
      // If main value is "other", also check that _other field has a value
      if (value === "other") {
        const otherHasValue =
          otherValue !== undefined &&
          otherValue !== null &&
          otherValue !== "" &&
          String(otherValue).trim().length > 0;
        return otherHasValue;
      }
      return mainHasValue;
    }

    // For multiselect/checkbox fields with enable_other, check both main array and _other value
    if ((field.type === "multiselect" || field.type === "checkbox") && field.enable_other) {
      const mainHasValue = Array.isArray(value) && value.length > 0;
      // _other field has value if it's a non-empty string
      const otherHasValue =
        otherValue !== undefined &&
        otherValue !== null &&
        otherValue !== "" &&
        String(otherValue).trim().length > 0;
      return mainHasValue || otherHasValue;
    }

    // Standard value checking for other field types
    if (value === undefined || value === null) return false;
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === "object") {
      // For objects (like address fields), check if any property has a non-empty value
      return Object.values(value).some(
        (v) => v !== null && v !== undefined && String(v).trim().length > 0
      );
    }
    if (typeof value === "boolean") {
      // For consent/terms/boolean fields that are required, value must be true
      // For optional boolean fields, any boolean value (true or false) is considered "has value"
      if (
        field.required &&
        (field.type === "consent" || field.type === "terms" || field.type === "boolean")
      ) {
        return value === true;
      }
      // For optional boolean fields, any boolean value means the user has interacted with it
      return true;
    }
    // For strings, numbers, etc., check if trimmed string has content
    return String(value).trim().length > 0;
  }, [value, otherValue, field.required, field.type, field.enable_other]);

  const canAdvance = field.required ? hasValue && !fieldError : !fieldError;

  const validateCurrent = useCallback(async () => {
    // Validate only the active field
    return form.trigger(field.question_key);
  }, [form, field.question_key]);

  const handlePrimary = useCallback(async () => {
    const ok = await validateCurrent();
    if (!ok) return;

    // Always call onNext since summary step handles final completion
    await onNext();
  }, [onNext, validateCurrent]);

  // Render summary step
  if (isSummaryStep) {
    // Watch all form values for the summary
    const allFormValues = form.getValues();
    return (
      <Card className="w-full max-w-2xl mx-auto">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold text-balance">Review Your Answers</CardTitle>
          <CardDescription className="text-base text-pretty">
            Please review your answers before submitting
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          <div className="space-y-4">
            {allFields.map((fieldItem, index) => {
              const fieldKey = fieldItem.question_key;
              const answer = allFormValues[fieldKey];
              const otherAnswer = allFormValues[`${fieldKey}_other`];
              const displayValue = formatDisplayValue(answer, fieldItem.type, {
                otherValue: otherAnswer,
                locale: fieldItem.locale,
                enable_other: fieldItem.enable_other,
              });

              return (
                <div
                  key={fieldKey}
                  onClick={() => goToField(index)}
                  className="border-b pb-4 last:border-b-0 hover:bg-muted/50 p-2 rounded-md cursor-pointer"
                >
                  <h3 className="font-medium text-sm text-muted-foreground mb-1">
                    Question {index + 1}
                  </h3>
                  <p className="font-medium mb-2">{fieldItem.label}</p>
                  <p className="text-sm text-muted-foreground">{displayValue}</p>
                </div>
              );
            })}
          </div>

          <div className="flex items-center gap-3 pt-4 justify-between">
            <Button
              variant="outline"
              onClick={onPrevious}
              disabled={!canGoPrevious || isSubmitting}
              className="flex items-center gap-2 bg-transparent cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>

            <Button
              onClick={onComplete}
              disabled={isSubmitting}
              className="flex items-center gap-2 cursor-pointer"
              aria-busy={isSubmitting}
            >
              Submit Form
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader className="text-center">
        <CardTitle className="text-2xl font-bold text-balance">{field.label}</CardTitle>
        {field.placeholder && (
          <CardDescription className="text-base text-pretty">{field.placeholder}</CardDescription>
        )}
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Keep mounted so RHF preserves value across steps */}
        <div className="contents">
          <FormField field={field} />
        </div>

        <div className="flex items-center gap-3 pt-4 justify-between">
          <Button
            variant="outline"
            onClick={onPrevious}
            disabled={!canGoPrevious || isSubmitting}
            className="flex items-center gap-2 bg-transparent cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
            Previous
          </Button>

          <Button
            onClick={handlePrimary}
            disabled={isSubmitting || !canAdvance}
            className="flex items-center gap-2 cursor-pointer"
            aria-busy={isSubmitting}
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
