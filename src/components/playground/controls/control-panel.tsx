"use client";

import { RotateCcwIcon, ShuffleIcon, SlidersHorizontalIcon } from "lucide-react";
import { Button } from "@/components/playground/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/playground/ui/drawer";
import { ControlRow } from "./control-row";
import type { Schema } from "./schema";
import type { ControlsApi } from "./use-controls";

function Rows<S extends Schema>({ api }: { api: ControlsApi<S> }) {
  return (
    <div className="flex flex-col gap-3">
      {Object.entries(api.schema).map(([k, c]) => (
        <ControlRow
          key={k}
          id={k}
          control={c}
          value={api.values[k]}
          onChange={(v) => api.set(k, v as never)}
        />
      ))}
    </div>
  );
}

function Actions<S extends Schema>({ api }: { api: ControlsApi<S> }) {
  return (
    <div className="flex gap-2">
      <Button variant="outline" className="h-11 min-w-11 flex-1 sm:h-9" onClick={api.reset} aria-label="Reset">
        <RotateCcwIcon />
        <span className="hidden sm:inline">Reset</span>
      </Button>
      <Button variant="outline" className="h-11 min-w-11 flex-1 sm:h-9" onClick={api.randomize} aria-label="Randomize">
        <ShuffleIcon />
        <span className="hidden sm:inline">Randomize</span>
      </Button>
    </div>
  );
}

/** Side panel on desktop (lg and up). Never covers the subject. */
type PanelProps<S extends Schema> = {
  api: ControlsApi<S>;
  /** Anything a prototype adds under Reset / Randomize, e.g. a "Generate code" button. */
  extra?: React.ReactNode;
};

export function ControlPanelAside<S extends Schema>({ api, extra }: PanelProps<S>) {
  return (
    <aside data-thumbnail-hide className="hidden w-72 shrink-0 flex-col gap-5 overflow-y-auto border-l p-5 lg:flex">
      <Rows api={api} />
      <Actions api={api} />
      {extra}
    </aside>
  );
}

/** Bottom sheet below lg, opened from a floating button. */
export function ControlPanelSheet<S extends Schema>({ api, extra }: PanelProps<S>) {
  return (
    <div data-thumbnail-hide className="fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] lg:hidden">
      <Drawer>
        <DrawerTrigger asChild>
          <Button size="icon" variant="secondary" className="size-12 rounded-full shadow-md" aria-label="Controls">
            <SlidersHorizontalIcon />
          </Button>
        </DrawerTrigger>
        <DrawerContent>
          <DrawerHeader className="sr-only">
            <DrawerTitle>Controls</DrawerTitle>
            <DrawerDescription>Tune the prototype</DrawerDescription>
          </DrawerHeader>
          <div className="flex flex-col gap-5 overflow-y-auto px-5 pt-2 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
            <Rows api={api} />
            <Actions api={api} />
            {extra}
          </div>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
