import type { ComponentType } from "react";
import * as savingWhatIRead from "./notes/saving-what-i-read.mdx";
import * as uiSkills from "./notes/ui-skills.mdx";

/**
 * Notes and writing.
 *
 * Each is an .mdx file in ./notes or ./writing that exports `meta` and
 * its body. To add one, write the file and add a line to its list below;
 * newest first is worked out from the date, not the order here.
 *
 *   - notes: short, ongoing, things I'm learning. Can change.
 *   - writing: finished pieces with an argument.
 */
export type Section = "notes" | "writing";

export type Meta = {
  title: string;
  /** yyyy-mm-dd */
  date: string;
  /** One line under the title. */
  dek?: string;
  /** Up to four points in the "In short" box. */
  summary?: string[];
};

export type Entry = Meta & { slug: string; section: Section };

type Module = { meta: Meta; default: ComponentType };

const notes: Record<string, Module> = {
  "saving-what-i-read": savingWhatIRead as unknown as Module,
  "ui-skills": uiSkills as unknown as Module,
};

const writing: Record<string, Module> = {};

const sections: Record<Section, Record<string, Module>> = { notes, writing };

export const SECTION_LABEL: Record<Section, string> = { notes: "Notes", writing: "Writing" };

export function entries(section: Section): Entry[] {
  return Object.entries(sections[section])
    .map(([slug, m]) => ({ ...m.meta, slug, section }))
    .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
}

export function find(section: Section, slug: string) {
  const m = sections[section][slug];
  return m ? { entry: entries(section).find((e) => e.slug === slug)!, Body: m.default } : null;
}

/** "Dec 15, 2026" */
export const longDate = (d: string) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
