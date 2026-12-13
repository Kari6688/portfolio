"use client";

import { useState } from "react";
import { CodeIcon } from "lucide-react";
import { Button } from "@/components/playground/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/playground/ui/dialog";
import { CodeBlock } from "./code-block";
import { SNIPPET_FORMATS, generateSnippet, type SnippetFormat } from "@/components/ripple/snippet";
import type { FieldParams } from "@/components/ripple/types";

/** "Generate code": the current settings as copy-paste HTML or a React component. */
export function CodeDialog({ params }: { params: FieldParams }) {
  const [format, setFormat] = useState<SnippetFormat>("HTML");
  const [frozen, setFrozen] = useState(params);

  return (
    <Dialog onOpenChange={(open) => open && setFrozen(params)}>
      <DialogTrigger asChild>
        <Button variant="secondary" className="h-11 w-full sm:h-9">
          <CodeIcon />
          Generate code
        </Button>
      </DialogTrigger>
      <DialogContent className="flex h-[85dvh] flex-col gap-4 sm:h-auto sm:max-h-[85dvh] sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Code</DialogTitle>
          <DialogDescription>Your current settings. No dependencies.</DialogDescription>
        </DialogHeader>
        <CodeBlock
          tabs={SNIPPET_FORMATS}
          tab={format}
          onTabChange={setFormat}
          code={generateSnippet(frozen, format)}
          className="flex-1"
        />
      </DialogContent>
    </Dialog>
  );
}
