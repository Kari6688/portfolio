/**
 * Day 14: favourite things of 2026, worth giving.
 *
 * A gathering, not a shop: objects, a few places, things to wear and to
 * read, each with a line on why it is here. `placeholder: true` marks
 * the ones still waiting for Karima's real list; the day stays shut on
 * the wall until they are swapped.
 *
 * `image` is a photo in /public/gifts (a cut-out on white or a
 * full-bleed shot, see `fit`). Without one, `art` names a stand-in
 * drawing in components/gifts/GiftArt.tsx, and a place with neither
 * shows a soft tone and its name.
 */
import type { Art } from "@/components/gifts/GiftArt";

export const categories = ["Objects", "Spaces", "Wardrobe", "Books"] as const;
export type Category = (typeof categories)[number];

export type Gift = {
  id: string;
  name: string;
  /** Who made it, or where it is. */
  maker: string;
  category: Category;
  /** Why it is here, in a sentence or two. */
  note: string;
  /** In dollars; null for a place, or anything without a price. */
  price: number | null;
  href?: string;
  image?: string;
  /** "contain" for a cut-out on white, "cover" for a photo that fills the frame. */
  fit?: "contain" | "cover";
  art?: Art;
  /** A colour for a place with no photo yet. */
  tone?: string;
  placeholder?: boolean;
};

export const gifts: Gift[] = [
  {
    id: "mug",
    name: "Stoneware mug",
    maker: "A small ceramics studio",
    category: "Objects",
    note: "Heavy enough to warm your hands, glazed darker inside than out, so the coffee always looks good in it.",
    price: 38,
    art: "mug",
    placeholder: true,
  },
  {
    id: "cafe",
    name: "A café with a window seat",
    maker: "Mile End, Montreal",
    category: "Spaces",
    note: "The seat by the window in the morning, before it fills up. The best place I found this year to start something.",
    price: null,
    tone: "#e9e1d4",
    placeholder: true,
  },
  {
    id: "notebook",
    name: "Lay-flat notebook",
    maker: "A Japanese stationer",
    category: "Objects",
    note: "The spine opens all the way, so the left page is as usable as the right, and a fountain pen doesn't show through.",
    price: 24,
    art: "notebook",
    placeholder: true,
  },
  {
    id: "scarf",
    name: "Lambswool scarf",
    maker: "A Scottish mill",
    category: "Wardrobe",
    note: "Long enough to wrap twice and soft enough to wear against your neck all winter.",
    price: 95,
    tone: "#d8d2c8",
    placeholder: true,
  },
  {
    id: "headphones",
    name: "Over-ear headphones",
    maker: "An audio company",
    category: "Objects",
    note: "Noise cancelling good enough to hear yourself think on a train, and they fold small.",
    price: 249,
    art: "headphones",
    placeholder: true,
  },
  {
    id: "books",
    name: "Two books I gave away twice",
    maker: "A favourite bookshop",
    category: "Books",
    note: "One about making things and one about paying attention. I lent both out and bought them again.",
    price: 45,
    art: "books",
    placeholder: true,
  },
  {
    id: "sauna",
    name: "A sauna by a lake",
    maker: "The Eastern Townships",
    category: "Spaces",
    note: "Hot, then the cold water, then sitting in the snow. A day there is the gift.",
    price: null,
    tone: "#dfe4e3",
    placeholder: true,
  },
  {
    id: "candle",
    name: "Candle in a tin",
    maker: "A Montreal chandler",
    category: "Objects",
    note: "Smells like a cold walk and a wood stove. The tin travels and the lid puts it out without smoke.",
    price: 32,
    art: "candle",
    placeholder: true,
  },
  {
    id: "pen",
    name: "Refillable pen",
    maker: "A German pen maker",
    category: "Objects",
    note: "Light, and it writes the first time every time. The only pen I didn't lose this year.",
    price: 29,
    art: "pen",
    placeholder: true,
  },
  {
    id: "gloves",
    name: "Leather gloves",
    maker: "A glove maker",
    category: "Wardrobe",
    note: "Unlined, so they soften to your hands and you can still use your phone in them.",
    price: 120,
    tone: "#e4d8cb",
    placeholder: true,
  },
  {
    id: "plant",
    name: "A forgiving plant",
    maker: "The corner florist",
    category: "Objects",
    note: "Grows towards whatever window it has and comes back from a missed week of water as if nothing happened.",
    price: 22,
    art: "plant",
    placeholder: true,
  },
  {
    id: "bookshop",
    name: "The bookshop on the corner",
    maker: "Plateau, Montreal",
    category: "Spaces",
    note: "Small enough to see every shelf in an hour, and the staff picks are always right.",
    price: null,
    tone: "#e6e0e8",
    placeholder: true,
  },
  {
    id: "camera",
    name: "Film camera",
    maker: "Second-hand, from a market",
    category: "Objects",
    note: "Thirty-six pictures and no screen, so you take the ones that matter and wait a week to see them.",
    price: 120,
    art: "camera",
    placeholder: true,
  },
];
