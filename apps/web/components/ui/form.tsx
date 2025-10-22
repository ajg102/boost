"use client";

import * as LabelPrimitive from "@radix-ui/react-label";
import { Slot } from "@radix-ui/react-slot";
import * as React from "react";
import {
  Controller,
  FormProvider,
  useFormContext,
  useFormState,
  type ControllerProps,
  type FieldPath,
  type FieldValues,
} from "react-hook-form";

import { Label } from "components/ui/label";
import { cn } from "lib/utils";

const Form = FormProvider;

type FormFieldContextValue<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>
> = {
  name: TName;
};

const FormFieldContext = React.createContext<FormFieldContextValue | undefined>(undefined);
const FormField = <
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>
>({
  ...props
}: ControllerProps<TFieldValues, TName>) => {
  return (
    <FormFieldContext.Provider value={{ name: props.name }}>
      <Controller {...props} />
    </FormFieldContext.Provider>
  );
};

const useFormField = () => {
  const fieldContext = React.useContext(FormFieldContext);
  const itemContext = React.useContext(FormItemContext);
  if (!fieldContext) throw new Error("useFormField should be used within <FormField>");
  if (!itemContext) throw new Error("useFormField should be used within <FormItem>");
  const { getFieldState } = useFormContext();
  const formState = useFormState({ name: fieldContext.name });
  const fieldState = getFieldState(fieldContext.name, formState);
  const { id } = itemContext;

  return {
    id,
    name: fieldContext.name,
    formItemId: `${id}-form-item`,
    formDescriptionId: `${id}-form-item-description`,
    formMessageId: `${id}-form-item-message`,
    ...fieldState,
  };
};

type FormItemContextValue = {
  id: string;
};

const FormItemContext = React.createContext<FormItemContextValue>({} as FormItemContextValue);

/**
 * Provides a form item container and supplies a unique item id via FormItemContext.
 *
 * Generates a stable id using React.useId(), exposes it through FormItemContext for nested
 * form primitives (e.g., FormLabel, FormControl, FormDescription, FormMessage), and renders
 * a div with data-slot="form-item" and a default "grid gap-2" layout. Additional div props
 * (including `className`) are forwarded to the rendered container.
 *
 * @returns A React element that wraps its children in a FormItemContext provider and renders
 * a styled div as the form item container.
 */
function FormItem({ className, ...props }: React.ComponentProps<"div">) {
  const id = React.useId();

  return (
    <FormItemContext.Provider value={{ id }}>
      <div data-slot="form-item" className={cn("grid gap-2", className)} {...props} />
    </FormItemContext.Provider>
  );
}

/**
 * Renders a form label tied to the current FormItem and reflects validation state.
 *
 * Uses useFormField() to obtain the field's `formItemId` (used as `htmlFor`) and `error`
 * (sets `data-error` and conditional destructive styling). Accepts the same props as
 * LabelPrimitive.Root and forwards them to the underlying Label.
 *
 * @returns A Label element connected to the current form item and styled when there is an error.
 */
function FormLabel({ className, ...props }: React.ComponentProps<typeof LabelPrimitive.Root>) {
  const { error, formItemId } = useFormField();

  return (
    <Label
      data-slot="form-label"
      data-error={!!error}
      className={cn("data-[error=true]:text-destructive", className)}
      htmlFor={formItemId}
      {...props}
    />
  );
}

/**
 * A form control wrapper that connects a Radix Slot to the current form field's IDs and ARIA state.
 *
 * Renders a Slot with the form item's id, `aria-describedby` pointing to the field description (and message when there is an error),
 * and `aria-invalid` set when the field has a validation error. Relies on `useFormField()` for the current field context.
 */
function FormControl({ ...props }: React.ComponentProps<typeof Slot>) {
  const { error, formItemId, formDescriptionId, formMessageId } = useFormField();

  return (
    <Slot
      data-slot="form-control"
      id={formItemId}
      aria-describedby={!error ? `${formDescriptionId}` : `${formDescriptionId} ${formMessageId}`}
      aria-invalid={!!error}
      {...props}
    />
  );
}

/**
 * Renders the descriptive text for the current form field.
 *
 * Uses useFormField() to obtain the description element id (used for aria-describedby) and applies default muted styling.
 *
 * @param props - Standard HTML `<p>` props; `className` is merged with the component's default classes.
 * @returns The paragraph element that serves as the form field description.
 */
function FormDescription({ className, ...props }: React.ComponentProps<"p">) {
  const { formDescriptionId } = useFormField();

  return (
    <p
      data-slot="form-description"
      id={formDescriptionId}
      className={cn("text-muted-foreground text-sm", className)}
      {...props}
    />
  );
}

/**
 * Renders the form field's message area — either the current validation error message or the component's children.
 *
 * If there is no message to display (neither an error message nor children), the component returns `null`.
 * The element receives the form message id from the surrounding form item context and uses the `data-slot="form-message"`
 * attribute so it can be targeted by slot-based styling.
 *
 * @returns A paragraph element containing the message, or `null` when there's nothing to show.
 */
function FormMessage({ className, ...props }: React.ComponentProps<"p">) {
  const { error, formMessageId } = useFormField();
  const body = error ? String(error?.message ?? "") : props.children;

  if (!body) {
    return null;
  }

  return (
    <p
      data-slot="form-message"
      id={formMessageId}
      className={cn("text-destructive text-sm", className)}
      {...props}
    >
      {body}
    </p>
  );
}

export {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  useFormField,
};
