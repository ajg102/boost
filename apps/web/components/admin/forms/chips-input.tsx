"use client";

import { Input } from "components/ui/input";
import { useState } from "react";

interface ChipsInputProps {
  values: string[];
  onChange: (vals: string[]) => void;
  placeholder?: string;
}

export default function ChipsInput({ values, onChange, placeholder }: ChipsInputProps) {
  const [input, setInput] = useState<string>("");
  const add = (val: string) => {
    const v = val.trim();
    if (!v) return;
    if (values.includes(v)) return;
    onChange([...values, v]);
    setInput("");
  };
  const remove = (val: string) => onChange(values.filter((x) => x !== val));
  return (
    <div className="border rounded-md p-2">
      <div className="flex flex-wrap gap-2 mb-2">
        {values.map((v) => (
          <span
            key={v}
            className="inline-flex items-center gap-2 bg-muted px-2 py-1 rounded text-sm"
          >
            {v}
            <button
              type="button"
              className="text-muted-foreground hover:text-foreground"
              onClick={(e) => {
                e.preventDefault();
                remove(v);
              }}
              aria-label={`Remove ${v}`}
            >
              ×
            </button>
          </span>
        ))}
      </div>
      <Input
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            add(input);
          }
        }}
        placeholder={placeholder}
      />
    </div>
  );
}
