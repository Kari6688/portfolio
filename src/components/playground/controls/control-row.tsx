"use client";

import { Label } from "@/components/playground/ui/label";
import { Slider } from "@/components/playground/ui/slider";
import { Switch } from "@/components/playground/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/playground/ui/select";
import type { Control } from "./schema";

type Props = { id: string; control: Control; value: unknown; onChange: (v: unknown) => void };

export function ControlRow({ id, control, value, onChange }: Props) {
  const inputId = `control-${id}`;

  if (control.type === "toggle") {
    return (
      <Label htmlFor={inputId} className="flex min-h-11 cursor-pointer items-center justify-between gap-4 font-normal">
        {control.label}
        <Switch id={inputId} checked={value as boolean} onCheckedChange={onChange} />
      </Label>
    );
  }

  if (control.type === "select") {
    return (
      <div className="flex min-h-11 items-center justify-between gap-4">
        <Label htmlFor={inputId} className="font-normal">{control.label}</Label>
        <Select value={value as string} onValueChange={onChange}>
          <SelectTrigger id={inputId} className="h-11 min-w-32 sm:h-9">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {control.options.map((o) => (
              <SelectItem key={o} value={o}>{o}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    );
  }

  if (control.type === "color") {
    return (
      <Label htmlFor={inputId} className="flex min-h-11 cursor-pointer items-center justify-between gap-4 font-normal">
        {control.label}
        <input
          id={inputId}
          type="color"
          value={value as string}
          onChange={(e) => onChange(e.target.value)}
          className="size-9 cursor-pointer rounded-md border bg-transparent p-0.5"
        />
      </Label>
    );
  }

  const v = value as number;
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between text-sm">
        <Label htmlFor={inputId} className="font-normal">{control.label}</Label>
        <span className="font-mono text-xs tabular-nums text-muted-foreground">
          {v}
          {control.unit}
        </span>
      </div>
      <Slider
        id={inputId}
        aria-label={control.label}
        min={control.min}
        max={control.max}
        step={control.step}
        value={[v]}
        onValueChange={([n]) => onChange(n)}
        className="py-3"
      />
    </div>
  );
}
