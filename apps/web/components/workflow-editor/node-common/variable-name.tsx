"use client";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "components/ui/form";
import { Input } from "components/ui/input";
import { Path, UseFormReturn } from "react-hook-form";

type VariableNameProps<T extends { variableName: string }> = {
  form: UseFormReturn<T>;
  watchVariableName: string;
};

export const VariableName = <T extends { variableName: string }>({
  form,
  watchVariableName,
}: VariableNameProps<T>) => {
  return (
    <FormField
      control={form.control}
      name={"variableName" as Path<T>}
      render={({ field }) => (
        <FormItem>
          <FormLabel>Variable Name</FormLabel>
          <FormControl>
            <Input placeholder="my_variable" {...field} value={field.value || ""} />
          </FormControl>
          <FormDescription>
            The variable name to reference the response in other nodes. Must be alphanumeric and
            underscore.
            <br />
            <span className="text-xs text-muted-foreground">
              Example: <code>{watchVariableName}</code> will be referenced as{" "}
              {`{{ ${watchVariableName}.data.value }}`}
            </span>
          </FormDescription>
          <FormMessage />
        </FormItem>
      )}
    />
  );
};
