"use client";

import type { FieldDescriptor } from "@boost/integrations";
import { Button } from "components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "components/ui/popover";
import { useDebouncedCallback } from "hooks/use-debounced-callback";
import { cn } from "lib/utils";
import { Check, ChevronsUpDown } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

/**
 * Combobox component for selecting target fields with search capability
 */
export function TargetFieldCombobox({
  fields,
  value,
  onValueChange,
  placeholder = "Select target field...",
  disabledFields = [],
}: {
  fields: FieldDescriptor[];
  value?: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  disabledFields?: string[]; // Array of field IDs that should be disabled
}) {
  const [open, setOpen] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const [debouncedSearchValue, setDebouncedSearchValue] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const selectedField = fields.find((f) => f.id === value);

  // Debounced callback that sets search value and scrolls to top
  const debouncedSetSearch = useDebouncedCallback((searchValue: string) => {
    setDebouncedSearchValue(searchValue);
    // Scroll to top after DOM updates
    if (open) {
      setTimeout(() => {
        const scrollableElement = listRef.current?.querySelector(
          '[data-slot="command-list"]'
        ) as HTMLElement;
        if (scrollableElement) {
          scrollableElement.scrollTo({ top: 0, behavior: "instant" });
        }
      }, 0);
    }
  }, 300);

  useEffect(() => {
    debouncedSetSearch(inputValue);
  }, [inputValue, debouncedSetSearch]);

  // Filter fields based on debounced search value
  const filteredFields = useMemo(() => {
    if (!debouncedSearchValue.trim()) {
      return fields;
    }
    const searchLower = debouncedSearchValue.toLowerCase();
    return fields.filter(
      (field) =>
        field.label.toLowerCase().includes(searchLower) ||
        field.id.toLowerCase().includes(searchLower) ||
        field.dataType?.toLowerCase().includes(searchLower)
    );
  }, [fields, debouncedSearchValue]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between"
        >
          {selectedField ? (
            <div className="flex flex-col items-start">
              <span>{selectedField.label}</span>
            </div>
          ) : (
            <span className="text-muted-foreground">{placeholder}</span>
          )}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-full p-0" align="start" ref={listRef}>
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Search fields..."
            value={inputValue}
            onValueChange={setInputValue}
          />
          <CommandList>
            <CommandEmpty>No field found.</CommandEmpty>
            <CommandGroup>
              {filteredFields.map((field) => {
                const isDisabled = disabledFields.includes(field.id) && field.id !== value;
                return (
                  <CommandItem
                    key={field.id}
                    value={`${field.label} ${field.id} ${field.dataType}`}
                    onSelect={() => {
                      if (!isDisabled) {
                        onValueChange(field.id);
                        setOpen(false);
                        setInputValue("");
                        setDebouncedSearchValue("");
                      }
                    }}
                    disabled={isDisabled}
                    className={cn(isDisabled && "opacity-50 cursor-not-allowed")}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        value === field.id ? "opacity-100" : "opacity-0"
                      )}
                    />
                    <div className="flex flex-col">
                      <span>{field.label}</span>
                      <span className="text-xs text-gray-500">
                        {field.dataType}
                        {field.required && " • Required"}
                        {isDisabled && " • Already mapped"}
                      </span>
                    </div>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
