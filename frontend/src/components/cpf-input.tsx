"use client";

import { forwardRef, useState } from "react";
import { Input } from "@/components/ui/input";

function formatCpf(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
}

export function rawCpf(formatted: string): string {
  return formatted.replace(/\D/g, "");
}

interface CPFInputProps extends Omit<React.ComponentProps<typeof Input>, "onChange" | "value"> {
  value?: string;
  defaultValue?: string;
  onChange?: (raw: string) => void;
}

export const CPFInput = forwardRef<HTMLInputElement, CPFInputProps>(
  function CPFInput({ value, defaultValue, onChange, ...props }, ref) {
    const [internal, setInternal] = useState(() => formatCpf(defaultValue ?? ""));

    const displayed = value !== undefined ? formatCpf(value) : internal;

    function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
      const formatted = formatCpf(e.target.value);
      if (value === undefined) {
        setInternal(formatted);
      }
      onChange?.(rawCpf(formatted));
    }

    return (
      <Input
        ref={ref}
        {...props}
        value={displayed}
        onChange={handleChange}
        placeholder="000.000.000-00"
        maxLength={14}
        inputMode="numeric"
      />
    );
  }
);
