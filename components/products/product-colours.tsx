"use client";
import { useState } from "react";
import { PRODUCT_COLOURS } from "@/lib/catalogue/suggestions";
export function ProductColours({
  value,
  onChange,
  disabled = false,
  quantities,
  onQuantitiesChange,
}: {
  value: string[];
  onChange: (value: string[]) => void;
  disabled?: boolean;
  quantities?: Record<string, string>;
  onQuantitiesChange?: (value: Record<string, string>) => void;
}) {
  const [custom, setCustom] = useState("");
  const choices=[...value,...PRODUCT_COLOURS].filter((colour,index,all)=>all.findIndex(c=>c.toLowerCase()===colour.toLowerCase())===index);
  return (
    <fieldset
      disabled={disabled}
      className="my-4 rounded-xl border border-slate-200 p-4"
    >
      <legend className="px-2 text-sm font-semibold">
        Available colours · optional
      </legend>
      <p className="mb-3 text-xs text-slate-500">
        Tick the colours in stock. Enter the available quantity for each. Leave
        all unticked for products without a colour choice.
      </p>
      <div className="flex flex-wrap gap-3">
        {choices.map((colour) => (
          <label key={colour} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={value.includes(colour)}
              disabled={!value.includes(colour)&&value.length>=100}
              onChange={(e) =>
                onChange(
                  e.target.checked
                    ? [...value, colour]
                    : value.filter((c) => c !== colour),
                )
              }
            />
            {colour}
          </label>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <input
          aria-label="Another product colour"
          maxLength={30}
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          placeholder="Another colour or finish"
          className="rounded-lg border p-2 text-sm"
        />
        <button
          type="button"
          className="text-sm font-semibold text-emerald-700"
          disabled={
            value.length>=100 || !custom.trim() ||
            value.some((c) => c.toLowerCase() === custom.trim().toLowerCase())
          }
          onClick={() => {
            onChange([...value, choices.find(c=>c.toLowerCase()===custom.trim().toLowerCase())??custom.trim()]);
            setCustom("");
          }}
        >
          Add colour
        </button>
      </div>
      {quantities && onQuantitiesChange && value.length > 0 && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {value.map((colour) => (
            <label className="flex flex-col gap-1 text-sm" key={colour}>
              {colour} · available
              <input
                type="number"
                aria-label={`${colour} available quantity`}
                min="0"
                max="999999999"
                step="1"
                required
                value={quantities[colour] ?? ""}
                onChange={(e) =>
                  onQuantitiesChange({
                    ...quantities,
                    [colour]: e.target.value,
                  })
                }
                className="rounded-lg border p-2"
              />
            </label>
          ))}
        </div>
      )}
    </fieldset>
  );
}
