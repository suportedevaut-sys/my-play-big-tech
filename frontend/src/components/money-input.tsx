"use client";

import { forwardRef, useState } from "react";
import { Input } from "@/components/ui/input";

function formatMoney(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (!digits) return "";
  const num = parseInt(digits, 10) / 100;
  return num.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function toNumber(formatted: string): number {
  if (!formatted) return 0;
  return parseFloat(formatted.replace(/\./g, "").replace(",", ".")) || 0;
}

interface MoneyInputProps extends Omit<React.ComponentProps<typeof Input>, "onChange" | "value"> {
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
}

export const MoneyInput = forwardRef<HTMLInputElement, MoneyInputProps>(
  function MoneyInput({ value, defaultValue, onChange, ...props }, ref) {
    const [internal, setInternal] = useState(() => {
      if (defaultValue !== undefined && defaultValue > 0) {
        return defaultValue.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      }
      return "";
    });

    const displayed = value !== undefined
      ? value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : internal;

    function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
      const formatted = formatMoney(e.target.value);
      if (value === undefined) {
        setInternal(formatted);
      }
      onChange?.(toNumber(formatted));
    }

    return (
      <div className="relative">
        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
          R$
        </span>
        <Input
          ref={ref}
          {...props}
          value={displayed}
          onChange={handleChange}
          className={`pl-8 ${props.className ?? ""}`}
          inputMode="numeric"
          placeholder="0,00"
        />
      </div>
    );
  }
);
