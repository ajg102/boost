"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormWithQuestions } from "app/actions/admin/forms/listForms";
import { publishForm } from "app/actions/admin/forms/publishForm";
import updateForm from "app/actions/admin/forms/updateForm";
import { Button } from "components/ui/button";
import { Card, CardContent, CardHeader } from "components/ui/card";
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
import { Label } from "components/ui/label";
import { Separator } from "components/ui/separator";
import { Textarea } from "components/ui/textarea";
import { Plus } from "lucide-react";
import { isErr } from "models/error/utils";
import { FormBuilderSchema, formBuilderSchemaWithKeyChecks } from "models/forms/admin-forms.zod";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";
import { v4 } from "uuid";
import FormPreview from "./admin-form-preview";
import FormBuilderField from "./form-builder-field";
import FormBuilderHeader from "./form-builder-header";

interface FormBuilderProps {
  initialForm: FormWithQuestions;
}

/**
 * Interactive form builder UI for editing a form and its questions with live validation, draft handling, and publish/save actions.
 *
 * Renders an editable form draft (title, description, and ordered questions), provides controls to add, remove, reorder, and preview questions, and exposes save and publish flows that communicate changes to the backend. The component keeps draft state in a react-hook-form instance and synchronizes with the provided `initialForm`.
 *
 * @param initialForm - The form (including metadata and questions) used to initialize and populate the builder draft.
 * @returns The FormBuilder React element.
 */
export default function FormBuilder({ initialForm }: FormBuilderProps) {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(true);

  const form = useForm<FormBuilderSchema>({
    resolver: zodResolver(formBuilderSchemaWithKeyChecks),
    defaultValues: { title: "", description: "", questions: [], completion_message_markdown: "" },
    mode: "onChange",
  });

  const { fields, append, insert, remove, replace, move } = useFieldArray({
    control: form.control,
    name: "questions",
    keyName: "field_id",
  });

  const handleSave = async (values: FormBuilderSchema) => {
    const isValid = await form.trigger();

    if (!isValid) {
      toast.error("Please fix all validation errors before saving.");
      return;
    }

    const formData = {
      ...values,
      questions: values.questions.map((q, index) => ({
        ...q,
        position: index,
      })),
    };

    const res = await updateForm({
      tenantId: initialForm.tenant_id,
      formId: initialForm.id,
      formData,
    });
    if (isErr(res)) {
      toast.error(res.error.message);
      return;
    }
    toast.success(
      res.data.formId !== initialForm.id
        ? "Breaking changes saved to a new draft version"
        : "Form saved"
    );
    if (res.data.formId !== initialForm.id) {
      router.push(`/admin/${res.data.tenantId}/forms/${initialForm.slug}?v=${res.data.formId}`);
    } else {
      router.refresh();
    }
  };

  const resetDraftFromSelected = useCallback(() => {
    if (initialForm) {
      form.setValue("title", initialForm.title);
      form.setValue("description", initialForm.description ?? "");
      const base = initialForm.questions;
      replace(base);
    } else {
      form.reset({ title: "", description: "", questions: [] });
    }
    // form is stable
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialForm]);

  useEffect(() => {
    resetDraftFromSelected();
  }, [initialForm, resetDraftFromSelected]);

  const newQuestion = (insertPosition?: number) => {
    const current = fields || [];
    return {
      id: v4(),
      form_id: initialForm.id,
      position: insertPosition ?? current.length, // Use insert position or append to end
      type: "text" as const,
      label: "New question",
      placeholder: null,
      required: false,
      options: null,
      question_key: "",
      enable_other: false,
      step: null,
      min: null,
      max: null,
      accept: null,
      locale: "en-US",
    };
  };

  const addFieldTop = () => {
    insert(0, newQuestion(0));
  };

  const addFieldBottom = () => {
    const current = form.getValues("questions") || [];
    append(newQuestion(current.length));
  };

  const addFieldAt = (index: number) => {
    insert(index, newQuestion(index));
  };

  const deleteField = (index: number) => {
    remove(index);
  };

  const moveFieldUp = (index: number) => {
    if (index === 0) return;
    move(index, index - 1);
  };

  const moveFieldDown = (index: number) => {
    if (index === fields.length - 1) return;
    move(index, index + 1);
  };

  const handlePublish = async () => {
    const res = await publishForm({ tenantId: initialForm.tenant_id, formId: initialForm.id });
    if (isErr(res)) {
      toast.error(res.error.message);
      return;
    }
    toast.success("Form published");
    router.refresh();
  };

  return (
    <Form {...form}>
      <form
        id="form-builder-form"
        onSubmit={form.handleSubmit(handleSave)}
        className="lg:col-span-2"
      >
        <Card>
          <CardHeader>
            <FormBuilderHeader
              isEditing={isEditing}
              isSubmitting={form.formState.isSubmitting}
              onEdit={() => setIsEditing((prev) => !prev)}
              onPublish={handlePublish}
              slug={initialForm.slug}
              version={initialForm.version}
              state={initialForm.state}
              title={form.watch("title")}
            />
          </CardHeader>
          <CardContent className="space-y-8">
            {isEditing ? (
              <>
                <div className="space-y-6">
                  <div className="grid gap-6 md:grid-cols-2">
                    <FormField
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
                      <Label htmlFor="slug">Slug</Label>
                      <Input name="slug" value={initialForm.slug} disabled className="w-full" />
                    </div>
                  </div>
                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem className="w-full">
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                          <Textarea {...field} className="w-full min-h-[90px]" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="completion_message_markdown"
                    render={({ field }) => (
                      <FormItem className="w-full">
                        <FormLabel>Completion Message</FormLabel>

                        <FormControl>
                          <Textarea
                            {...field}
                            value={field.value || ""}
                            className="w-full min-h-[90px]"
                          />
                        </FormControl>
                        <FormDescription>Supports Markdown formatting.</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <Separator />

                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold">Questions</h3>
                    <div className="flex gap-2">
                      <Button type="button" size="sm" variant="outline" onClick={addFieldTop}>
                        <Plus className="h-4 w-4 mr-1" /> Add Top
                      </Button>
                      <Button type="button" size="sm" onClick={addFieldBottom}>
                        <Plus className="h-4 w-4 mr-1" /> Add Bottom
                      </Button>
                    </div>
                  </div>

                  {fields.map((q, index) => (
                    <FormBuilderField
                      key={q.id}
                      field={q}
                      index={index}
                      form={form}
                      addFieldAt={addFieldAt}
                      moveFieldUp={moveFieldUp}
                      moveFieldDown={moveFieldDown}
                      deleteField={deleteField}
                      totalFields={fields.length}
                    />
                  ))}

                  <div className="flex justify-end">
                    <Button type="button" size="sm" onClick={addFieldBottom}>
                      <Plus className="h-4 w-4 mr-1" /> Add Question
                    </Button>
                  </div>
                </div>
              </>
            ) : (
              <FormPreview
                title={form.watch("title")}
                description={form.watch("description")}
                questions={form.watch("questions") || []}
              />
            )}
          </CardContent>
        </Card>
      </form>
    </Form>
  );
}
