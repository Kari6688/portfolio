import Link from "next/link";
import { entries, longDate } from "@/content";

/** The notes, newest first. Each opens at its own address, /notes/<slug>. */
export default function Notes({ embedded }: { embedded: boolean }) {
  return (
    <ol className={`flex flex-col gap-1 pb-24 @3xl:pt-12 ${embedded ? "pt-13" : "pt-5"}`}>
      {entries("notes").map((e) => (
        <li key={e.slug}>
          <Link
            href={`/notes/${e.slug}`}
            className="-mx-3 flex flex-col gap-1 rounded-lg px-3 py-3 transition-colors hover:bg-muted"
          >
            <span className="flex items-baseline justify-between gap-4">
              <span className="text-[15px] leading-snug">{e.title}</span>
              <span className="shrink-0 text-[13px] text-muted-foreground tabular-nums">{longDate(e.date)}</span>
            </span>
            {e.dek ? <span className="text-[13px] leading-snug text-pretty text-muted-foreground">{e.dek}</span> : null}
          </Link>
        </li>
      ))}
    </ol>
  );
}
