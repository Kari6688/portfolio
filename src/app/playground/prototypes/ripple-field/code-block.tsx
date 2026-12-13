"use client";

import { useMemo, useState } from "react";
import { CheckIcon, CopyIcon } from "lucide-react";
import { highlight } from "sugar-high";
import { Button } from "@/components/playground/ui/button";
import { cn } from "@/lib/playground/utils";

type Props<T extends string> = {
  tabs: readonly T[];
  tab: T;
  onTabChange: (t: T) => void;
  code: string;
  className?: string;
};

/**
 * A code card: tabs on the left, copy top right, highlighted code below.
 * Colours come from the --sh-* tokens in playground.css.
 */
export function CodeBlock<T extends string>({ tabs, tab, onTabChange, code, className }: Props<T>) {
  const [copied, setCopied] = useState(false);
  // sugar-high escapes the source; the input is our own generated code.
  const html = useMemo(() => highlight(code), [code]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard blocked: the code stays selectable.
    }
  }

  return (
    <div className={cn("flex min-h-0 flex-col overflow-hidden rounded-xl border bg-muted/60", className)}>
      <div className="flex items-center gap-1 border-b px-2 py-1.5">
        <div role="tablist" aria-label="Format" className="flex gap-1">
          {tabs.map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={t === tab}
              onClick={() => onTabChange(t)}
              className={cn(
                "h-9 rounded-md border px-3 font-mono text-sm transition-colors",
                t === tab
                  ? "border-border bg-background text-foreground shadow-xs"
                  : "border-transparent text-muted-foreground hover:text-foreground active:text-foreground",
              )}
            >
              {t}
            </button>
          ))}
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={copy}
          aria-label={copied ? "Copied" : "Copy code"}
          className="ml-auto size-11 text-muted-foreground hover:text-foreground sm:size-9"
        >
          {copied ? <CheckIcon /> : <CopyIcon />}
        </Button>
      </div>
      <pre className="code-block min-h-0 flex-1 overflow-y-auto p-4 font-mono text-[13px] leading-6 select-text">
        <code dangerouslySetInnerHTML={{ __html: html }} />
      </pre>
    </div>
  );
}
