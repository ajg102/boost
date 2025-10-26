"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { publishForm } from "app/actions/admin/forms/publishForm";
import { FormWithQuestions, saveForm } from "app/actions/admin/forms/saveForm";
import FormPreview from "components/admin/forms/admin-form-preview";
import QuestionsSection from "components/admin/forms/questions-section";
import {
  draftToSaveQuestion,
  FormFieldWithKey,
  isBreakingChange,
  sanitizeKey,
  uniqueQuestionKey,
} from "components/admin/forms/utils";
import { Button } from "components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "components/ui/card";
import {
  Form,
  FormControl,
  FormItem,
  FormLabel,
  FormMessage,
  FormField as ShadFormField,
} from "components/ui/form";
import { Input } from "components/ui/input";
import { Label } from "components/ui/label";
import { Separator } from "components/ui/separator";
import { Textarea } from "components/ui/textarea";
import { useUnsavedChanges } from "hooks/use-unsaved-changes";
import { Edit, Eye, Save, Upload } from "lucide-react";
import { isErr } from "models/error/utils";
import { formBuilderSchema, FormBuilderSchema } from "models/forms/admin-forms.zod";
import { useCallback, useEffect, useState } from "react";
import { FormProvider, useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";

interface FormBuilderProps {
  initialForm: FormWithQuestions;
}

/**
 * Render an editor and preview UI for a form, allowing adding, editing, reordering, saving, and publishing questions.
 *
 * Initializes editor state from the provided form (title, description, questions, slug, version, state) and tracks unsaved changes.
 *
 * @param initialForm - Source form used to populate the editor (includes title, description, questions, slug, version, state, tenant and form identifiers)
 * @returns The FormBuilder React element
 */
export function FormBuilder({ initialForm }: FormBuilderProps) {
  const [isEditing, setIsEditing] = useState(true);
  const [currentForm, setCurrentForm] = useState(initialForm);

  const form = useForm<FormBuilderSchema>({
    resolver: zodResolver(formBuilderSchema),
    defaultValues: { title: "", description: "", questions: [] },
    mode: "onChange",
  });
  const { fields, append, insert, remove, update } = useFieldArray({
    control: form.control,
    name: "questions",
  });

  const resetDraftFromSelected = useCallback(() => {
    if (currentForm) {
      form.setValue("title", currentForm.title);
      form.setValue("description", currentForm.description ?? "");
      // Ensure question_key exists for all and maintain positions
      const base = (currentForm.questions || []) as FormFieldWithKey[];
      const withKeys: FormFieldWithKey[] = base.map((q, idx, arr) => ({
        ...q,
        position: q.position ?? idx, // Ensure position is set, fallback to array index
        question_key: q.question_key ?? uniqueQuestionKey(arr, sanitizeKey(q.label)),
      }));
      form.setValue("questions", withKeys as any, { shouldDirty: false, shouldValidate: false });
    } else {
      form.reset({ title: "", description: "", questions: [] });
    }
  }, [currentForm, form]);

  useEffect(() => {
    resetDraftFromSelected();
  }, [currentForm, resetDraftFromSelected]);

  // Track unsaved changes
  const hasUnsavedChanges = form.formState.isDirty;
  useUnsavedChanges({ hasUnsavedChanges });

  const newQuestion = (baseKeySource?: string, insertPosition?: number) => {
    const current = form.getValues("questions") || [];
    return {
      id: `temp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      form_id: currentForm.id,
      position: insertPosition ?? current.length, // Use insert position or append to end
      type: "text" as const,
      label: "New question",
      placeholder: null,
      required: false,
      options: null,
      created_at: new Date(),
      updated_at: new Date(),
      question_key: uniqueQuestionKey(current as any, baseKeySource || "new_question"),
    };
  };

  const addFieldTop = () => {
    insert(0, newQuestion(undefined, 0));
  };

  const addFieldBottom = () => {
    const current = form.getValues("questions") || [];
    append(newQuestion(undefined, current.length));
  };

  const addFieldAt = (index: number) => {
    insert(index, newQuestion(undefined, index));
  };

  const updateField = (index: number, updates: Partial<FormFieldWithKey>) => {
    const next = { ...fields[index], ...updates } as any;
    update(index, next);
  };

  const deleteField = (index: number) => {
    remove(index);
  };

  const handleSave = async () => {
    const currentValues = form.getValues();
    const breaking = isBreakingChange(
      (currentForm.questions || []) as FormFieldWithKey[],
      (currentValues.questions || []) as FormFieldWithKey[]
    );

    const saved = await saveForm({
      tenantId: currentForm.tenant_id,
      formId: currentForm.id,
      title: currentValues.title,
      description: currentValues.description,
      questions: (currentValues.questions || []).map((q, index) =>
        draftToSaveQuestion({
          ...(q as FormFieldWithKey),
          position: index, // Set position to current array index
        })
      ),
      breakingChange: currentForm.state === "published" ? breaking : false,
    });

    if (isErr(saved)) {
      toast.error(saved.error.message);
      return;
    }

    // Update local form reference to the saved/possibly-new draft and clear dirty state
    const nextForm = saved.data;
    if (nextForm) {
      setCurrentForm(nextForm);
      form.reset(currentValues);
    }

    toast.success(
      currentForm.state === "published"
        ? breaking
          ? "Breaking changes saved to a new draft version"
          : "Changes saved to live form"
        : "Draft changes saved"
    );
  };

  const handlePublish = async () => {
    const res = await publishForm({ tenantId: currentForm.tenant_id, formId: currentForm.id });
    if (isErr(res)) {
      toast.error(res.error.message);
      return;
    }
    toast.success("Form published");
  };

  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>{form.watch("title") || currentForm.slug || ""}</CardTitle>
            <CardDescription>
              {currentForm.slug} • v{currentForm.version} • {String(currentForm.state)}
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => setIsEditing((v) => !v)}>
              {isEditing ? <Eye className="h-4 w-4" /> : <Edit className="h-4 w-4" />}
              {isEditing ? "Preview" : "Edit"}
            </Button>
            <Button size="sm" onClick={handleSave} disabled={form.formState.isSubmitting}>
              <Save className="h-4 w-4 mr-1" /> Save
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={handlePublish}
              disabled={currentForm.state === "published" || form.formState.isSubmitting}
            >
              <Upload className="h-4 w-4 mr-1" /> Publish
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-8">
        {isEditing ? (
          <FormProvider {...form}>
            <Form {...form}>
              <div className="space-y-6">
                <div className="grid gap-6 md:grid-cols-2">
                  <ShadFormField
                    control={form.control}
                    name="title"
                    rules={{ required: "Title is required" }}
                    render={({ field }) => (
                      <FormItem className="w-full">
                        <FormLabel>Title</FormLabel>
                        <FormControl>
                          <Input {...field} className="w-full" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="w-full space-y-2">
                    <Label>Slug</Label>
                    <Input value={currentForm.slug || ""} disabled className="w-full" />
                  </div>
                </div>
                <ShadFormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem className="w-full">
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea {...field} className="w-full min-h-[90px]" />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>

              <Separator />

              <QuestionsSection
                questions={(form.watch("questions") as any) || []}
                onAddTop={addFieldTop}
                onAddBottom={addFieldBottom}
                onAddAt={addFieldAt}
                onChangeAt={(index, updates) => {
                  const current = form.getValues("questions") as any[];
                  const next = { ...current[index], ...updates };
                  form.setValue(`questions.${index}` as any, next as any, {
                    shouldDirty: true,
                  });
                }}
                onDeleteAt={(index) => deleteField(index)}
              />
            </Form>
          </FormProvider>
        ) : (
          <FormPreview
            title={form.watch("title")}
            description={form.watch("description")}
            questions={(form.watch("questions") as any) || []}
          />
        )}
      </CardContent>
    </Card>
  );
}
