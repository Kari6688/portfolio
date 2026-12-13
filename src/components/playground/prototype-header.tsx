import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";
import { Button } from "@/components/playground/ui/button";
import { ThemeToggle } from "./theme-toggle";

/** The only chrome around a prototype. `back` is off on public /p pages, which must not link into the private gallery. */
export function PrototypeHeader({ back = true }: { back?: boolean }) {
  return (
    <header data-thumbnail-hide className="flex h-14 items-center justify-between px-2 sm:px-4">
      {back ? (
        <Button asChild variant="ghost" className="h-11 min-w-11 px-3">
          <Link href="/playground" aria-label="All prototypes">
            <ArrowLeftIcon />
            <span className="hidden sm:inline">All prototypes</span>
          </Link>
        </Button>
      ) : (
        <span />
      )}
      <ThemeToggle />
    </header>
  );
}
