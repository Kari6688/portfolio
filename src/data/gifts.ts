/**
 * Day 14: favourite things of 2026, worth giving.
 *
 * A gathering, not a shop: each thing is a cut-out photo in
 * /public/gifts with its name and price under it, and a line on why it
 * is here when it is opened. `placeholder: true` marks the ones whose
 * name, maker, note or price are still to come from Karima; the day
 * stays shut on the wall until they are in.
 *
 * `categories` is the order of the tabs; a kind with nothing in it does
 * not get one.
 */
export const categories = ["Home", "Wardrobe", "Everyday", "Spaces", "Books"] as const;
export type Category = (typeof categories)[number];

export type Gift = {
  id: string;
  name: string;
  /** Who made it, or where it is. */
  maker?: string;
  category: Category;
  /** Why it is here, in a sentence or two. */
  note?: string;
  /** In dollars; null for a place, or until the price is in. */
  price: number | null;
  href?: string;
  /** A photo in /public/gifts. Cut-outs on transparent are the default. */
  image?: string;
  /** "contain" (default) for a cut-out, "cover" for a photo that fills the frame. */
  fit?: "contain" | "cover";
  placeholder?: boolean;
};

export const gifts: Gift[] = [
  {
    id: "globe-lamp",
    name: "Globe lamp",
    category: "Home",
    price: null,
    image: "/gifts/globe-lamp.webp",
    placeholder: true,
  },
  {
    id: "black-ankle-boot",
    name: "Black ankle boot",
    category: "Wardrobe",
    price: null,
    image: "/gifts/black-ankle-boot.webp",
    placeholder: true,
  },
  {
    id: "aesop-hwyl",
    name: "Aesop Hwyl",
    category: "Everyday",
    price: null,
    image: "/gifts/aesop-hwyl.webp",
    placeholder: true,
  },
  {
    id: "white-kettle",
    name: "White kettle",
    category: "Home",
    price: null,
    image: "/gifts/white-kettle.webp",
    placeholder: true,
  },
  {
    id: "charcoal-top",
    name: "Charcoal top",
    category: "Wardrobe",
    price: null,
    image: "/gifts/charcoal-top.webp",
    placeholder: true,
  },
  {
    id: "black-notebook",
    name: "Black notebook",
    category: "Everyday",
    price: null,
    image: "/gifts/black-notebook.webp",
    placeholder: true,
  },
  {
    id: "mushroom-lamp",
    name: "Mushroom lamp",
    category: "Home",
    price: null,
    image: "/gifts/mushroom-lamp.webp",
    placeholder: true,
  },
  {
    id: "navy-sneaker",
    name: "Navy sneaker",
    category: "Wardrobe",
    price: null,
    image: "/gifts/navy-sneaker.webp",
    placeholder: true,
  },
  {
    id: "blue-travel-mug",
    name: "Blue travel mug",
    category: "Everyday",
    price: null,
    image: "/gifts/blue-travel-mug.webp",
    placeholder: true,
  },
  {
    id: "jasmine-candle",
    name: "Jasmine candle",
    category: "Home",
    price: null,
    image: "/gifts/jasmine-candle.webp",
    placeholder: true,
  },
  {
    id: "gray-hooded-jacket",
    name: "Grey hooded jacket",
    category: "Wardrobe",
    price: null,
    image: "/gifts/gray-hooded-jacket.webp",
    placeholder: true,
  },
  {
    id: "gel-pen",
    name: "Gel pen",
    category: "Everyday",
    price: null,
    image: "/gifts/gel-pen.webp",
    placeholder: true,
  },
  {
    id: "woven-coaster",
    name: "Woven coaster",
    category: "Home",
    price: null,
    image: "/gifts/woven-coaster.webp",
    placeholder: true,
  },
];
