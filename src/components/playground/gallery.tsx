"use client";

import { useMemo, useState } from "react";
import { Input } from "@/components/playground/ui/input";
import { Label } from "@/components/playground/ui/label";
import { Switch } from "@/components/playground/ui/switch";
import { Toggle } from "@/components/playground/ui/toggle";
import type { Prototype } from "@/lib/playground/prototype-types";
import { allTags, filterPrototypes } from "./gallery-filter";
import { PrototypeCard } from "./prototype-card";

export function Gallery({ prototypes }: { prototypes: Prototype[] }) {
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState<string | null>(null);
  const [showHidden, setShowHidden] = useState(false);

  const tags = useMemo(() => allTags(prototypes), [prototypes]);
  const hiddenCount = prototypes.filter((p) => p.hidden).length;
  const visible = filterPrototypes(prototypes, { query, tag, showHidden });

  return (
    <div className="flex flex-col gap-4">
      <Input
        type="search"
        placeholder="Search"
        aria-label="Search prototypes"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="h-11 text-base md:text-sm"
      />
      {(tags.length > 0 || hiddenCount > 0) && (
        <div className="flex flex-wrap items-center gap-1.5">
          {tags.map((t) => (
            <Toggle
              key={t}
              size="sm"
              variant="outline"
              pressed={tag === t}
              onPressedChange={(on) => setTag(on ? t : null)}
              className="h-9 rounded-full px-3 text-xs"
            >
              {t}
            </Toggle>
          ))}
          {hiddenCount > 0 && (
            <Label className="ml-auto flex min-h-11 cursor-pointer items-center gap-2 text-sm text-muted-foreground">
              <Switch checked={showHidden} onCheckedChange={setShowHidden} />
              Hidden
            </Label>
          )}
        </div>
      )}
      {visible.length === 0 ? (
        <p className="py-16 text-center text-sm text-muted-foreground">
          {prototypes.length === 0 ? "No prototypes yet." : "Nothing matches."}
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {visible.map((p) => (
            <li key={p.slug}>
              <PrototypeCard prototype={p} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
