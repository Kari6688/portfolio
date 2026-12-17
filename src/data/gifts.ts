/**
 * Day 14: the small things, favourite objects from 2026.
 *
 * A gathering, not a shop: each thing is a cut-out photo in
 * /public/gifts with its name under it. Opened, it shows the brand, the
 * name and a link to get it. Brands and links come from Karima's Notion
 * list (tracking parameters stripped).
 *
 * `categories` is the order of the tabs; a kind with nothing in it does
 * not get one.
 */
export const categories = [
  "Home",
  "Wardrobe",
  "Everyday",
  "Spaces",
  "Books",
] as const;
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
  /**
   * "contain" (default) for a cut-out, "cover" for a photo that fills the
   * frame, "photo" for a shop's picture on white, which is blended into
   * the tile so its white drops away.
   */
  fit?: "contain" | "cover" | "photo";
};

export const gifts: Gift[] = [
  {
    id: "globe-lamp",
    name: "Fado lamp",
    maker: "IKEA",
    category: "Home",
    price: null,
    href: "https://www.ikea.com/us/en/p/fado-table-lamp-white-70096377/",
    image: "/gifts/globe-lamp.webp",
  },
  {
    id: "black-ankle-boot",
    name: "Wally ankle boot",
    maker: "Staud",
    category: "Wardrobe",
    price: null,
    href: "https://staud.clothing/products/wally-ankle-boot-black?variant=40419006939309",
    image: "/gifts/black-ankle-boot.webp",
  },
  {
    id: "aesop-hwyl",
    name: "Hwyl eau de parfum",
    maker: "Aesop",
    category: "Everyday",
    price: null,
    href: "https://www.aesop.com/fragrance/silently--hwyl-eau-de-parfum/FR43.html",
    image: "/gifts/aesop-hwyl.webp",
  },
  {
    id: "white-kettle",
    name: "Stagg EKG electric kettle",
    maker: "Fellow",
    category: "Home",
    price: null,
    href: "https://fellowproducts.com/collections/kettles/products/stagg-ekg-electric-pour-over-kettle?variant=29453806469235",
    image: "/gifts/white-kettle.webp",
  },
  {
    id: "charcoal-top",
    name: "Seamless top",
    maker: "Bandit",
    category: "Wardrobe",
    price: null,
    href: "https://banditrunning.com/products/womens-seamless-top-charcoal-heather-grey-black?variant=67631798747286",
    image: "/gifts/charcoal-top.webp",
  },
  {
    id: "black-notebook",
    name: "A5 open-flat notebook",
    maker: "Muji",
    category: "Everyday",
    price: null,
    href: "https://www.muji.us/products/high-quality-paper-open-flat-lined-notebook?variant=42550491873470",
    image: "/gifts/black-notebook.webp",
  },
  {
    id: "mushroom-lamp",
    name: "Dejsa lamp",
    maker: "IKEA",
    category: "Home",
    price: null,
    href: "https://www.ikea.com/us/en/p/dejsa-table-lamp-beige-opal-glass-00404987/",
    image: "/gifts/mushroom-lamp.webp",
  },
  {
    id: "navy-sneaker",
    name: "Riviera sneaker",
    maker: "APL",
    category: "Wardrobe",
    price: null,
    href: "https://www.athleticpropulsionlabs.com/collections/womens-riviera/products/womens-apl-riviera-navy-ivory-gum",
    image: "/gifts/navy-sneaker.webp",
  },
  {
    id: "blue-travel-mug",
    name: "Carter Move mug",
    maker: "Fellow",
    category: "Everyday",
    price: null,
    href: "https://fellowproducts.com/collections/travel-mugs/products/carter-move-mug?variant=46261278769252",
    image: "/gifts/blue-travel-mug.webp",
  },
  {
    id: "jasmine-candle",
    name: "Jasmine candle",
    maker: "Muji",
    category: "Home",
    price: null,
    href: "https://www.muji.us/products/fragrance-candle-jasmine-ocz9cc4a",
    image: "/gifts/jasmine-candle.webp",
  },
  {
    id: "gray-hooded-jacket",
    name: "Running windbreaker",
    maker: "Uniqlo",
    category: "Wardrobe",
    price: null,
    href: "https://www.uniqlo.com/us/en/products/E485671-000/00?colorDisplayCode=03",
    image: "/gifts/gray-hooded-jacket.webp",
  },
  {
    id: "gel-pen",
    name: "0.38 gel pen",
    maker: "Muji",
    category: "Everyday",
    price: null,
    href: "https://www.muji.us/products/gel-ink-cap-type-pen-0-38mm?variant=45544414249150",
    image: "/gifts/gel-pen.webp",
  },
  {
    id: "woven-coaster",
    name: "Rattan coaster",
    maker: "Muji",
    category: "Home",
    price: null,
    href: "https://www.muji.us/products/rattan-coaster-mday0s",
    image: "/gifts/woven-coaster.webp",
  },
];
