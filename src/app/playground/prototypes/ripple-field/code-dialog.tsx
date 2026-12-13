"use client";

import { useState } from "react";
import { CheckIcon, CodeIcon, CopyIcon } from "lucide-react";
import { Button } from "@/components/playground/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/playground/ui/dialog";
import { generateSnippet } from "./snippet";
import type { FieldParams } from "./types";

/** "Generate code": the current settings as a standalone canvas + script, ready to copy. */
export function CodeDialog({ params }: { params: FieldParams }) {
  const [copied, setCopied] = useState(false);
  const [code, setCode] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard blocked: the block is selectable, so it can still be copied by hand.
    }
  }

  return (
    <Dialog onOpenChange={(open) => open && setCode(generateSnippet(params))}>
      <DialogTrigger asChild>
        <Button variant="secondary" className="h-11 w-full sm:h-9">
          <CodeIcon />
          Generate code
        </Button>
      </DialogTrigger>
      <DialogContent className="flex max-h-[85dvh] flex-col gap-3 sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Code</DialogTitle>
          <DialogDescription>Your current settings. Paste anywhere; no dependencies.</DialogDescription>
        </DialogHeader>
        <pre className="min-h-0 flex-1 overflow-y-auto rounded-md border bg-muted p-3 font-mono text-xs leading-relaxed select-text">
          <code>{code}</code>
        </pre>
        <Button onClick={copy} className="h-11 sm:h-9">
          {copied ? <CheckIcon /> : <CopyIcon />}
          {copied ? "Copied" : "Copy"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
