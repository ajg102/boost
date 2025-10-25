"use client";

import { format } from "date-fns";
import { useRouter, useSearchParams } from "next/navigation";
import { type DateRange } from "react-day-picker";
import { Button } from "./ui/button";

import { Calendar } from "components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "components/ui/popover";
import { cn } from "lib/utils";
import { ChevronDownIcon } from "lucide-react";
import { useState } from "react";
import { Label } from "./ui/label";

export function RangePicker({
  noLabel,
  align,
  className,
}: {
  noLabel?: boolean;
  align?: "start" | "end";
  className?: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Get dates from search params or use sensible defaults (last 30 days)
  const getDefaultRange = (): DateRange => {
    const to = new Date();
    const from = new Date();
    from.setDate(from.getDate() - 30);
    return { from, to };
  };

  const getDateRangeFromParams = (): DateRange | undefined => {
    const fromParam = searchParams.get("from");
    const toParam = searchParams.get("to");

    if (fromParam && toParam) {
      const from = new Date(fromParam);
      const to = new Date(toParam);
      if (!isNaN(from.getTime()) && !isNaN(to.getTime())) {
        return { from, to };
      }
    }

    return getDefaultRange();
  };

  const [dateRange, setDateRange] = useState<DateRange | undefined>(getDateRangeFromParams());

  // Update URL when date range changes
  const handleDateSelect = (range: DateRange | undefined) => {
    setDateRange(range);

    if (range?.from && range?.to) {
      const params = new URLSearchParams(searchParams);
      params.set("from", format(range.from, "yyyy-MM-dd"));
      params.set("to", format(range.to, "yyyy-MM-dd"));
      router.push(`?${params.toString()}`);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {!noLabel && (
        <Label htmlFor="dates" className="px-1">
          Select date range
        </Label>
      )}
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            id="dates"
            className={cn("w-56 justify-between font-normal", className)}
          >
            {dateRange?.from && dateRange?.to
              ? `${dateRange.from.toLocaleDateString()} - ${dateRange.to.toLocaleDateString()}`
              : "Select date"}
            <ChevronDownIcon />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto overflow-hidden mt-2" align={align}>
          <Calendar
            mode="range"
            defaultMonth={dateRange?.from}
            selected={dateRange}
            onSelect={handleDateSelect}
            numberOfMonths={2}
            showOutsideDays={false}
            className="rounded-lg border shadow-sm"
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}
