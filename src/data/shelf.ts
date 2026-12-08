/**
 * The shelf: design resources, links and other things worth keeping.
 *
 * ── Adding something ────────────────────────────────────────────────
 * Add one line to `links` below and push. That is the whole of it:
 *
 *   { title: "Fontshare", url: "https://www.fontshare.com", folder: "Type/Free", note: "Good free faces", added: "2026-12-08" },
 *
 *   title   what it is called
 *   url     where it lives
 *   folder  where it sits, as a path. "Type/Free" is a folder called
 *           Free inside one called Type. A folder that does not exist
 *           yet is made by being named, so there is nothing to set up.
 *   note    optional: one line on why it is here
 *   added   optional: the day it went on, as YYYY-MM-DD. The newest
 *           ones are marked, and the Index view is sorted by it.
 *
 * Folders are shown in the order they first appear in this list, and
 * links inside a folder in the order they are written.
 *
 * ── Private folders ─────────────────────────────────────────────────
 * `privateFolders` are shown on the shelf with a lock and no way in.
 * Only their names are listed: this file is public, so anything you do
 * not want seen does not go in it at all.
 *
 * The list below is a starting set to show the shape. Swap in your own.
 */

export type ShelfLink = {
  title: string;
  url: string;
  folder: string;
  note?: string;
  added?: string;
};

export const links: ShelfLink[] = [
  /* Type */
  { title: "Pangram Pangram", url: "https://pangrampangram.com", folder: "Type/Foundries", note: "Where Neue Montreal, Editorial Old and NeueBit come from", added: "2026-12-01" },
  { title: "Klim Type Foundry", url: "https://klim.co.nz", folder: "Type/Foundries", note: "Read the essays behind each face", added: "2026-11-20" },
  { title: "Commercial Type", url: "https://commercialtype.com", folder: "Type/Foundries", added: "2026-11-02" },
  { title: "Fontshare", url: "https://www.fontshare.com", folder: "Type/Free", note: "Free faces that do not look free", added: "2026-10-14" },
  { title: "Google Fonts", url: "https://fonts.google.com", folder: "Type/Free", added: "2026-09-03" },
  { title: "Fonts In Use", url: "https://fontsinuse.com", folder: "Type/Reading", note: "Type spotted in the wild, catalogued", added: "2026-10-30" },

  /* Motion */
  { title: "Motion", url: "https://motion.dev", folder: "Motion/Tools", note: "What this site animates with", added: "2026-12-04" },
  { title: "cubic-bezier.com", url: "https://cubic-bezier.com", folder: "Motion/Tools", note: "Drag a curve, copy the numbers", added: "2026-11-11" },
  { title: "Easings", url: "https://easings.net", folder: "Motion/Tools", added: "2026-08-22" },
  { title: "animations.dev", url: "https://animations.dev", folder: "Motion/Learning", note: "Emil Kowalski on why motion feels right", added: "2026-12-06" },
  { title: "Josh W. Comeau", url: "https://www.joshwcomeau.com", folder: "Motion/Learning", note: "Interactive explainers done properly", added: "2026-09-19" },

  /* Colour */
  { title: "Coolors", url: "https://coolors.co", folder: "Colour", note: "Space bar until something works", added: "2026-07-15" },
  { title: "Huemint", url: "https://huemint.com", folder: "Colour", added: "2026-10-02" },
  { title: "Realtime Colors", url: "https://www.realtimecolors.com", folder: "Colour", note: "A palette tried on a real page", added: "2026-11-27" },

  /* Icons */
  { title: "Phosphor", url: "https://phosphoricons.com", folder: "Icons", added: "2026-06-30" },
  { title: "Lucide", url: "https://lucide.dev", folder: "Icons", added: "2026-08-08" },

  /* Inspiration */
  { title: "Godly", url: "https://godly.website", folder: "Inspiration/Sites", note: "Astronomically good web design", added: "2026-11-30" },
  { title: "Siteinspire", url: "https://www.siteinspire.com", folder: "Inspiration/Sites", added: "2026-05-17" },
  { title: "Mobbin", url: "https://mobbin.com", folder: "Inspiration/Apps", note: "Real flows from real apps", added: "2026-10-21" },
  { title: "Are.na", url: "https://www.are.na", folder: "Inspiration", note: "Where the rest of the collecting happens", added: "2026-12-07" },

  /* Tools */
  { title: "Figma", url: "https://www.figma.com", folder: "Tools", added: "2026-01-10" },
  { title: "Rive", url: "https://rive.app", folder: "Tools", note: "Interactive animation with state machines", added: "2026-11-15" },
  { title: "Spline", url: "https://spline.design", folder: "Tools", note: "3D in the browser, no Blender", added: "2026-09-27" },

  /* Reading */
  { title: "Laws of UX", url: "https://lawsofux.com", folder: "Reading", added: "2026-04-04" },
  { title: "Refactoring UI", url: "https://www.refactoringui.com", folder: "Reading", note: "Small fixes that add up", added: "2026-03-12" },
];

/** Shown with a lock, by name only. Nothing inside them is published. */
export const privateFolders: string[] = ["Inspiration/Client moodboards", "Sketchbook", "Type/Licences"];
