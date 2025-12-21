"use client";

import type React from "react";

import { Input } from "components/ui/input";
import { forwardRef, useEffect, useRef, useState } from "react";

interface InputMaskProps extends React.InputHTMLAttributes<HTMLInputElement> {
  mask: string;
  value?: string;
  onValueChange?: (value: string) => void;
}

export const InputMask = forwardRef<HTMLInputElement, InputMaskProps>(
  ({ mask, value = "", onValueChange, onChange, ...props }, ref) => {
    const [displayValue, setDisplayValue] = useState("");
    const internalRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
      setDisplayValue(applyMask(value, mask));
    }, [value, mask]);

    const applyMask = (val: string, maskPattern: string): string => {
      if (!val) return "";
      const cleanValue = String(val).replace(/\D/g, "");
      let result = "";
      let valueIndex = 0;

      for (let i = 0; i < maskPattern.length && valueIndex < cleanValue.length; i++) {
        if (maskPattern[i] === "9") {
          result += cleanValue[valueIndex];
          valueIndex++;
        } else {
          result += maskPattern[i];
        }
      }

      return result;
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const rawValue = e.target.value.replace(/\D/g, "");
      const masked = applyMask(rawValue, mask);
      setDisplayValue(masked);
      onValueChange?.(rawValue);
      onChange?.(e);
    };

    return (
      <Input {...props} ref={ref || internalRef} value={displayValue} onChange={handleChange} />
    );
  }
);

InputMask.displayName = "InputMask";
