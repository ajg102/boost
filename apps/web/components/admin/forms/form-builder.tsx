"use client";
import { formFieldType } from "@boost/types";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormWithQuestions } from "app/actions/admin/forms/listForms";
import { publishForm } from "app/actions/admin/forms/publishForm";
import updateForm from "app/actions/admin/forms/updateForm";
import { Button } from "components/ui/button";
import { Card, CardContent, CardHeader } from "components/ui/card";
import { Checkbox } from "components/ui/checkbox";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "components/ui/form";
import { Input } from "components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "components/ui/input-group";
import { Label } from "components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "components/ui/select";
import { Separator } from "components/ui/separator";
import { Textarea } from "components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "components/ui/tooltip";
import { ArrowDown, ArrowUp, InfoIcon, Plus, Trash2 } from "lucide-react";
import { isErr } from "models/error/utils";
import { FormBuilderSchema, formBuilderSchemaWithKeyChecks } from "models/forms/admin-forms.zod";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import slugify from "slugify";
import { toast } from "sonner";
import { v4 } from "uuid";
import FormPreview from "./admin-form-preview";
import ChipsInput from "./chips-input";
import FormBuilderHeader from "./form-builder-header";

const SUPPORTED_TYPES: string[] = [
  formFieldType.enum.text,
  formFieldType.enum.textarea,
  formFieldType.enum.select,
  formFieldType.enum.checkbox,
  formFieldType.enum.integer,
  formFieldType.enum.boolean,
];

interface FormBuilderProps {
  initialForm: FormWithQuestions;
}

export default function FormBuilder({ initialForm }: FormBuilderProps) {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(true);

  const form = useForm<FormBuilderSchema>({
    resolver: zodResolver(formBuilderSchemaWithKeyChecks),
    defaultValues: { title: "", description: "", questions: [] },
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

    const res = await updateForm({
      tenantId: initialForm.tenant_id,
      formId: initialForm.id,
      formData: values,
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
  }, [initialForm, form, replace]);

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
                </div>

                <Separator />

                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold">Questions</h3>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={addFieldTop}>
                        <Plus className="h-4 w-4 mr-1" /> Add Top
                      </Button>
                      <Button size="sm" onClick={addFieldBottom}>
                        <Plus className="h-4 w-4 mr-1" /> Add Bottom
                      </Button>
                    </div>
                  </div>

                  {fields.map((q, index) => (
                    <div key={q.id} className="group">
                      {index > 0 && (
                        <div className="relative my-2">
                          <div className="h-px bg-border" />
                          <div className="absolute inset-0 flex justify-center">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="opacity-0 group-hover:opacity-100 focus:opacity-100 focus-visible:opacity-100 group-focus-within:opacity-100 -mt-3 bg-background"
                              onClick={() => addFieldAt(index)}
                            >
                              <Plus className="h-4 w-4 mr-1" /> Add here
                            </Button>
                          </div>
                        </div>
                      )}

                      <Card>
                        <CardContent className="pt-6 space-y-6 grid gap-6 md:grid-cols-2">
                          <FormField
                            control={form.control}
                            name={`questions.${index}.question_key`}
                            render={({ field }) => (
                              <FormItem className="w-full col-span-full">
                                <FormLabel>Question Key</FormLabel>
                                <FormControl>
                                  <InputGroup>
                                    <InputGroupInput
                                      {...field}
                                      onChange={(e) =>
                                        field.onChange(
                                          slugify(e.target.value, { lower: true, trim: false })
                                        )
                                      }
                                      onBlur={(e) =>
                                        field.onChange(
                                          slugify(e.target.value, { lower: true, trim: true })
                                        )
                                      }
                                      className="w-full"
                                    />
                                    <InputGroupAddon align="inline-end">
                                      <Tooltip>
                                        <TooltipTrigger asChild>
                                          <InputGroupButton
                                            variant="ghost"
                                            aria-label="Info"
                                            size="icon-xs"
                                          >
                                            <InfoIcon />
                                          </InputGroupButton>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                          <p>
                                            The question key is used to map this question's answers
                                            to connected integrations
                                          </p>
                                        </TooltipContent>
                                      </Tooltip>
                                    </InputGroupAddon>
                                  </InputGroup>
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name={`questions.${index}.type`}
                            render={({ field }) => (
                              <FormItem className="w-full">
                                <FormLabel>Type</FormLabel>
                                <FormControl>
                                  <Select value={field.value} onValueChange={field.onChange}>
                                    <SelectTrigger className="w-full">
                                      <SelectValue placeholder="Select type" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {Object.values(formFieldType.enum)
                                        .sort()
                                        .map((type) => (
                                          <SelectItem
                                            key={type}
                                            value={type}
                                            disabled={!SUPPORTED_TYPES.includes(type)}
                                          >
                                            {type
                                              .split("_")
                                              .map(
                                                (word) =>
                                                  word.charAt(0).toUpperCase() + word.slice(1)
                                              )
                                              .join(" ")}
                                          </SelectItem>
                                        ))}
                                    </SelectContent>
                                  </Select>
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name={`questions.${index}.label`}
                            render={({ field }) => (
                              <FormItem className="w-full">
                                <FormLabel>Label</FormLabel>
                                <FormControl>
                                  <Input {...field} className="w-full" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name={`questions.${index}.placeholder`}
                            render={({ field }) => (
                              <FormItem className="w-full">
                                <FormLabel>Placeholder / Help text</FormLabel>
                                <FormControl>
                                  <Input {...field} value={field.value ?? ""} className="w-full" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name={`questions.${index}.required`}
                            render={({ field }) => (
                              <FormItem className="w-full">
                                <FormLabel>Required</FormLabel>
                                <FormControl>
                                  <Checkbox
                                    checked={field.value}
                                    onCheckedChange={field.onChange}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          {(q.type === formFieldType.enum.select ||
                            q.type === formFieldType.enum.checkbox) && (
                            <FormField
                              control={form.control}
                              name={`questions.${index}.options`}
                              render={({ field }) => (
                                <FormItem className="col-span-full">
                                  <FormLabel>Options</FormLabel>
                                  <FormControl>
                                    <ChipsInput
                                      values={field.value ?? []}
                                      onChange={field.onChange}
                                      placeholder="Add option and press Enter"
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          )}

                          <div className="flex items-center justify-end col-span-full space-x-2">
                            <Button
                              size="sm"
                              type="button"
                              variant="outline"
                              disabled={index === 0}
                              onClick={() => moveFieldUp(index)}
                            >
                              <ArrowUp className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              type="button"
                              variant="outline"
                              disabled={index === fields.length - 1}
                              onClick={() => moveFieldDown(index)}
                            >
                              <ArrowDown className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              type="button"
                              variant="destructive"
                              onClick={() => deleteField(index)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  ))}

                  <div className="flex justify-end">
                    <Button size="sm" onClick={addFieldBottom}>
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
