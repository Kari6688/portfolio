import { takeaways } from "@/data/learnings";

export type View = "log" | "notes" | "takeaways" | "saved";

/** What the Learnings tab holds, in order. A note opens at /notes/<slug>, beside the same list. */
export const VIEWS: { id: View; label: string }[] = [
  { id: "log", label: "Log" },
  { id: "notes", label: "Notes" },
  ...(takeaways.length ? [{ id: "takeaways" as const, label: "Takeaways" }] : []),
  { id: "saved", label: "Saved" },
];

export const viewHref = (id: View) => (id === "log" ? "/learnings" : `/learnings#${id}`);
