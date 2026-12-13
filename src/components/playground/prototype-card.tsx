import Link from "next/link";
import { Badge } from "@/components/playground/ui/badge";
import type { Prototype } from "@/lib/playground/prototype-types";
import { Thumbnail } from "./thumbnail";

export function PrototypeCard({ prototype }: { prototype: Prototype }) {
  return (
    <Link
      href={`/playground/prototypes/${prototype.slug}`}
      className="group block overflow-hidden rounded-xl border bg-card text-card-foreground outline-none transition-colors hover:border-foreground/20 focus-visible:ring-[3px] focus-visible:ring-ring/50 active:border-foreground/30"
    >
      <Thumbnail prototype={prototype} />
      <div className="flex flex-col gap-1.5 p-4">
        <div className="flex items-center gap-2">
          <h2 className="font-medium">{prototype.title}</h2>
          {prototype.hidden && <Badge variant="outline">Hidden</Badge>}
          {prototype.public && <Badge variant="outline">Public</Badge>}
        </div>
        <p className="text-sm text-muted-foreground">{prototype.description}</p>
      </div>
    </Link>
  );
}
