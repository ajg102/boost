"use client";

import type { FormField as DbFormField } from "@boost/types";
import { FormField } from "components/tenant/dynamic-form-field";
import { Button } from "components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "components/ui/card";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useMemo } from "react";
import { useFormContext } from "react-hook-form";

interface QuestionnaireStepProps {
  field: DbFormField;
  onNext: () => void;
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

  // Prefer question_key (stable across versions); fallback to id
  const name = useMemo(() => (field as any).question_key ?? field.id, [field]);

  const value = form.watch(name);
  const fieldError = (form.formState.errors as any)[name];
  const hasValue = Array.isArray(value)
    ? value.length > 0
    : value !== undefined && value !== null && String(value).trim().length > 0;

  const canAdvance = field.required ? hasValue && !fieldError : !fieldError;

  const validateCurrent = useCallback(async () => {
    // Validate only the active field
    return form.trigger(name as any);
  }, [form, name]);

  const handlePrimary = useCallback(async () => {
    const ok = await validateCurrent();
    if (!ok) return;

    // Always call onNext since summary step handles final completion
    onNext();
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
              const fieldKey = fieldItem.question_key || fieldItem.id;
              const answer = allFormValues[fieldKey];
              const displayValue = Array.isArray(answer)
                ? answer.join(", ")
                : answer !== undefined && answer !== null
                ? String(answer)
                : "No answer provided";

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