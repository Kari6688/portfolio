/**
 * Day 14: favourite objects of 2026, worth giving.
 *
 * Each one is a parcel on the table: wrapped in its own paper, tied with
 * its own string, and the tag inside says what it is and why. Placeholders
 * for now — `placeholder: true` marks the ones still waiting for Karima's
 * real list, and the day stays shut on the wall until they are swapped.
 *
 * `art` names a drawing in components/gifts/GiftArt.tsx; `image`, when
 * there is one, is a cut-out photo in /public/gifts and wins over it.
 */
export type Wrap = "kraft" | "blue" | "dots" | "stripes" | "gingham" | "news" | "plaid" | "checks";

export type Art = "mug" | "notebook" | "candle" | "headphones" | "books" | "pen" | "plant" | "camera";

export type Gift = {
  id: string;
  name: string;
  /** Who made it, or where it is from. */
  maker: string;
  /** Why it is on the list, in a sentence. */
  why: string;
  /** Who it is a good present for. */
  forWhom: string;
  price: string;
  href?: string;
  wrap: Wrap;
  /** The string's colour. */
  ribbon: string;
  art: Art;
  image?: string;
  placeholder?: boolean;
};

export const gifts: Gift[] = [
  {
    id: "mug",
    name: "The mug I reach for first",
    maker: "A small ceramics studio",
    why: "Heavy enough to warm your hands, glazed so the inside is darker than the outside and the coffee always looks good in it.",
    forWhom: "Someone who makes their coffee slowly",
    price: "$38",
    wrap: "kraft",
    ribbon: "#f4f1ea",
    art: "mug",
    placeholder: true,
  },
  {
    id: "notebook",
    name: "A notebook that lies flat",
    maker: "A Japanese stationer",
    why: "The spine opens all the way, so the left page is as usable as the right, and the paper takes a fountain pen without showing through.",
    forWhom: "Someone who draws in meetings",
    price: "$24",
    wrap: "blue",
    ribbon: "#ffffff",
    art: "notebook",
    placeholder: true,
  },
  {
    id: "candle",
    name: "A candle in a tin",
    maker: "A Montreal chandler",
    why: "Smells like a cold walk and a wood stove. The tin travels, and the lid puts it out without smoke.",
    forWhom: "Someone who just moved",
    price: "$32",
    wrap: "dots",
    ribbon: "#c43b2f",
    art: "candle",
    placeholder: true,
  },
  {
    id: "headphones",
    name: "Headphones for focus",
    maker: "An audio company",
    why: "The noise cancelling is good enough to hear your own thinking on a train, and they fold small.",
    forWhom: "Someone who works in cafés",
    price: "$249",
    wrap: "stripes",
    ribbon: "#f2d27a",
    art: "headphones",
    placeholder: true,
  },
  {
    id: "books",
    name: "Two books I gave away twice",
    maker: "A favourite bookshop",
    why: "One about making things and one about paying attention. I lent both out and bought them again.",
    forWhom: "Someone between projects",
    price: "$45",
    wrap: "gingham",
    ribbon: "#b4302a",
    art: "books",
    placeholder: true,
  },
  {
    id: "pen",
    name: "A pen worth keeping",
    maker: "A German pen maker",
    why: "Refillable, light, and it writes the first time every time. It is the only pen I have not lost this year.",
    forWhom: "Someone who still writes letters",
    price: "$29",
    wrap: "news",
    ribbon: "#1c1a17",
    art: "pen",
    placeholder: true,
  },
  {
    id: "plant",
    name: "A plant that forgives you",
    maker: "The corner florist",
    why: "Grows towards whatever window it has and comes back from a missed week of water as if nothing happened.",
    forWhom: "Someone who thinks they kill plants",
    price: "$22",
    wrap: "plaid",
    ribbon: "#ffffff",
    art: "plant",
    placeholder: true,
  },
  {
    id: "camera",
    name: "A camera that only takes film",
    maker: "Second-hand, from a market",
    why: "Thirty-six pictures and no screen, so you take the ones that matter and wait a week to see them.",
    forWhom: "Someone who takes too many photos",
    price: "$120",
    wrap: "checks",
    ribbon: "#2600ff",
    art: "camera",
    placeholder: true,
  },
];
