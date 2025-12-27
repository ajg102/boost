"use client";
import { generateJourney } from "app/actions/journey/generateJourney";
import { Form } from "components/ui/form";
import { ProgressBar } from "components/ui/progress-bar";
import { isErr } from "models/error/utils";
import { useSession } from "next-auth/react";
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { FormWithQuestions } from "services/tenants/getForm";
import { toast } from "sonner";
import { AccountCreationForm } from "./account-creation-form";
import { LoadingScreen } from "./loading-screen";
import { QuestionnaireStep } from "./questionnaire-step";

type TenantFormWizardProps = {
  intakeForm: FormWithQuestions;
  initialAnswers: Record<string, unknown>;
};

/**
 * Render and manage a multi-step tenant intake form with per-field autosave, deep-linking, and a summary/completion flow.
 *
 * Initializes form state from `intakeForm` and `initialAnswers`, keeps the current question and summary state in the URL query,
 * auto-saves changed fields to the server when advancing, supports forward/back navigation between questions, and triggers final generation on completion.
 *
 * @param intakeForm - Form definition containing ordered `questions` and an `id` used for per-field saves
 * @param initialAnswers - Mapping of question keys to existing answers used to populate initial form values
 * @returns A React element rendering the tenant intake form wizard
 */
function TenantFormWizard({ intakeForm, initialAnswers }: TenantFormWizardProps) {
  const total = intakeForm.questions.length;
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams<{ tenantSlug: string; formSlug: string; journeyId: string }>();
  const { data: session } = useSession();

  const keys = useMemo(
    () => intakeForm.questions.map((q) => q.question_key),
    [intakeForm.questions]
  );
  const indexOfKey = useCallback((k: string | null) => (k ? keys.indexOf(k) : -1), [keys]);
  const keyAt = useCallback((i: number) => keys[i] ?? null, [keys]);

  // URL param for deep-linking the current question (optional)
  const urlKey = searchParams.get("q");
  const initialIndex = Math.max(0, urlKey ? indexOfKey(urlKey) : 0);

  // Simple local state for form navigation
  const [currentStep, setCurrentStep] = useState(initialIndex);

  // Initialize form with proper default values
  const formDefaultValues = useMemo(() => {
    // Create a proper default values object with all question keys initialized to undefined
    const defaults: Record<string, unknown> = {};
    intakeForm.questions.forEach((question) => {
      const key = question.question_key;
      // Only set values that exist in initialAnswers, otherwise leave undefined
      if (initialAnswers && key in initialAnswers) {
        defaults[key] = initialAnswers[key];
      }
    });
    return defaults;
  }, [intakeForm.questions, initialAnswers]);

  // Key to force form re-mounting when starting new journey
  const [formKey, setFormKey] = useState(0);

  const form = useForm({
    defaultValues: formDefaultValues,
    mode: "onChange",
    shouldUnregister: false, // Keep all fields registered so we can access all values
    shouldFocusError: false, // Prevent focus changes that might cause re-renders
    resetOptions: {
      keepDefaultValues: false, // Don't keep default values on reset
      keepValues: false, // Don't keep current values on reset
    },
  });

  // Update form when initialAnswers change (but avoid unnecessary resets)
  useEffect(() => {
    if (initialAnswers) {
      // Only reset if the values have actually changed
      const currentValues = form.getValues();
      const hasChanges = Object.keys(initialAnswers).some(
        (key) => currentValues[key] !== initialAnswers[key]
      );

      if (hasChanges) {
        // Force form re-mount for significant changes to prevent value bleeding
        setFormKey((prev) => prev + 1);
        form.reset(initialAnswers);
      }
    }
  }, [initialAnswers, form]);

  // —— Helpers to read current value from R-H-F ——
  const currentField = intakeForm.questions[currentStep];
  const currentKey = currentField?.question_key;

  if (!currentKey) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Unable to load question. Please refresh the page.</p>
      </div>
    );
  }

  const readCurrentValue = () => {
    const all = form.getValues();
    const mainValue = all[currentKey];

    const otherValue = all[`${currentKey}_other`];

    // For select/radio fields with enable_other, check if main value is OTHER_VALUE
    if (
      (currentField.type === "select" || currentField.type === "radio") &&
      currentField.enable_other &&
      mainValue === "__OTHER__" &&
      otherValue
    ) {
      // If main value is "__OTHER__" and _other has a value, return object format expected by normalize-answer
      return { other: otherValue };
    }

    // For multiselect/checkbox fields with enable_other, prefix _other value to distinguish it
    if (
      (currentField.type === "multiselect" || currentField.type === "checkbox") &&
      currentField.enable_other &&
      otherValue
    ) {
      const selectedValues = Array.isArray(mainValue) ? mainValue : [];

      return {
        selected: selectedValues,
        other: otherValue,
      };
    }

    return mainValue;
  };

  const goToField = (index: number) => {
    setSummary(false);
    setCurrentStep(index);
    setStateParam(keyAt(index));
  };

  // —— Router helpers to keep query in sync ——
  const setStateParam = (qKey?: string | null) => {
    const next = new URLSearchParams(searchParams.toString());

    if (qKey) next.set("q", qKey);
    else next.delete("q");
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  };

  const handlePrevious = () => {
    if (summary) {
      // Go back to the last question from summary
      setSummary(false);
      setStateParam(keyAt(total - 1));
      return;
    }

    // No auto-save when going back - just navigate
    const newStep = Math.max(0, currentStep - 1);
    setCurrentStep(newStep);
    const newKey = keyAt(newStep);
    setStateParam(newKey);
  };

  const handleSaveOnly = async () => {
    // Don't try to save if we don't have a journey session yet
    if (!params.journeyId) {
      return;
    }

    const value = readCurrentValue();
    const field = intakeForm.questions[currentStep];

    try {
      const response = await fetch(`/api/forms/${intakeForm.id}/field`, {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          field,
          journeySessionId: params.journeyId,
          value,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        console.error("Save failed:", data.error?.message || "Request failed");
      } else {
        // Mark field as clean by resetting with current values
        const currentValues = form.getValues();
        form.reset(currentValues);
      }
    } catch (error) {
      console.error("Save error:", error);
    }
  };

  const handleNext = async () => {
    // Only auto-save if field is dirty (has changed since last save)

    if (form.formState.dirtyFields[currentKey]) {
      await handleSaveOnly();
    }

    // If we're currently on the last question, go to summary
    if (currentStep === intakeForm.questions.length - 1) {
      setSummary(true);
      setStateParam(null);
      return;
    }

    // Otherwise, advance to the next question
    const newStep = Math.min(intakeForm.questions.length - 1, currentStep + 1);
    setCurrentStep(newStep);
    const newKey = keyAt(newStep);
    setStateParam(newKey);
  };

  const handleComplete = async () => {
    // Final submission logic - you can implement this based on your needs

    setLoading(true);
    setSummary(false);
    const res = await generateJourney({ journeySessionId: params.journeyId });

    if (res && isErr(res)) {
      toast.error(res.error.message);
      setLoading(false);
    }
  };

  if (loading) {
    return <LoadingScreen />;
  }

  if (session?.user.isAnonymous) {
    return <AccountCreationForm />;
  }

  return (
    <div className="min-h-screen bg-linear-to-br from-background to-muted p-4">
      <div className="max-w-4xl mx-auto space-y-6 py-8">
        <ProgressBar
          currentStep={summary ? total + 1 : currentStep + 1}
          totalSteps={total + 1}
          className="mb-8"
        />
        <FormProvider key={formKey} {...form}>
          <Form {...form}>
            <QuestionnaireStep
              field={summary ? intakeForm.questions[0] : intakeForm.questions[currentStep]}
              onNext={handleNext}
              onPrevious={handlePrevious}
              onSave={handleSaveOnly}
              canGoPrevious={summary ? true : currentStep > 0}
              isLastStep={summary}
              isSubmitting={form.formState.isSubmitting}
              onComplete={handleComplete}
              isSummaryStep={summary}
              goToField={goToField}
              allFields={intakeForm.questions}
              error={summary ? null : (form.formState.errors[currentKey]?.message as string | null)}
            />
          </Form>
        </FormProvider>
      </div>
    </div>
  );
}

export default TenantFormWizard;
