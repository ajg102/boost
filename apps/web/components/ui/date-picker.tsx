"use client";

import { Button } from "components/ui/button";
import { Calendar } from "components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "components/ui/popover";
import { format } from "date-fns";
import { cn } from "lib/utils";
import { CalendarIcon } from "lucide-react";
import { useState } from "react";

interface DatePickerProps {
  value?: string; // YYYY-MM-DD format
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  minDate?: Date;
  maxDate?: Date;
  className?: string;
}

/**
 * Reusable date picker component that stores dates as YYYY-MM-DD strings
 * to avoid timezone issues. Displays dates in a readable format.
 */
export function DatePicker({
  value,
  onChange,
  placeholder = "Pick a date",
  disabled = false,
  minDate,
  maxDate,
  className,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);

  // Convert YYYY-MM-DD string to Date object
  const dateValue = value
    ? (() => {
        const [year, month, day] = value.split("-");
        return new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
      })()
    : undefined;

  const handleSelect = (date: Date | undefined) => {
    if (date) {
      // Use date components directly to avoid timezone issues
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");
      onChange(`${year}-${month}-${day}`);
      setOpen(false);
    } else {
      onChange("");
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          disabled={disabled}
          className={cn(
            "w-full pl-3 text-left font-normal",
            !value && "text-muted-foreground",
            className
          )}
        >
          {value ? (
            (() => {
              const [year, month, day] = value.split("-");
              const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
              return format(date, "PPP");
            })()
          ) : (
            <span>{placeholder}</span>
          )}
          <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={dateValue}
          onSelect={handleSelect}
          disabled={(date) => {
            if (minDate && date < minDate) return true;
            if (maxDate && date > maxDate) return true;
            return false;
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
