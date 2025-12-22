import type { FormField as DbFormField } from "@boost/types";
import {
  FormControl,
  FormItem,
  FormLabel,
  FormMessage,
  FormField as ShadcnFormField,
} from "components/ui/form";
import { buildFieldRules } from "lib/forms/build-validation-rules";
import { useFormContext } from "react-hook-form";
import { FormFieldRenderer } from "./form-field-renderer";

interface FormFieldProps {
  field: DbFormField;
}

export function FormField({ field }: FormFieldProps) {
  const form = useFormContext();
  const fieldName = field.question_key;

  return (
    <ShadcnFormField
      control={form.control}
      name={fieldName}
      rules={buildFieldRules(field, form)}
      render={({ field: formField }) => (
        <FormItem>
          <FormLabel className="text-base font-medium sr-only">
            {field.label}
            {field.required && <span className="text-destructive ml-1">*</span>}
          </FormLabel>

          <FormControl>
            <FormFieldRenderer field={field} formField={formField} />
          </FormControl>

          <FormMessage />
        </FormItem>
      )}
    />
  );
}
