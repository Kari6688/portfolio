import type { Gift } from "./gifts";

/**
 * Day 15: wishlist for 2027, the things Karima wants next.
 *
 * Same shape as day 14's favourites (src/data/gifts.ts) and shown by the
 * same page. Names, brands and links come from the Wishlist tab of her
 * Notion list (tracking parameters stripped). No photos yet: drop a
 * cut-out in /public/gifts and set `image` to show it; until then each
 * one is a plain placeholder.
 */
export const wishes: Gift[] = [
  {
    id: "triangle-scarf",
    name: "Small cashmere triangle scarf",
    maker: "Aritzia",
    category: "Wardrobe",
    price: null,
    href: "https://www.aritzia.com/us/en/product/essential-cashmere-key-small-triangle-scarf/129313.html?color=4425",
  },
  {
    id: "honeysuckle-candle",
    name: "Honeysuckle candle",
    maker: "Loewe",
    category: "Home",
    price: null,
    href: "https://www.perfumesloewe.com/int/en_US/home-scents/honeysuckle/honeysuckle-candle-LWCandleHoneysuckle.html",
  },
  {
    id: "apron-loafers",
    name: "Arthur apron loafers",
    maker: "Aeyde",
    category: "Wardrobe",
    price: null,
    href: "https://www.ssense.com/en-us/women/product/aeyde/brown-arthur-apron-loafers/19505521",
  },
  {
    id: "node75-keyboard",
    name: "Node75 low-profile keyboard",
    maker: "NuPhy",
    category: "Everyday",
    price: null,
    href: "https://nuphy.com/products/nuphy-node-series-low-profile?variant=68441411321965",
  },
  {
    id: "vuja-de-bag",
    name: "Bag",
    maker: "Vuja Dé",
    category: "Wardrobe",
    price: null,
  },
  {
    id: "tomato-candle",
    name: "Heirloom tomato candle",
    maker: "Flamingo Estate",
    category: "Home",
    price: null,
    href: "https://flamingoestate.com/products/roma-heirloom-tomato-soy-wax-candle",
  },
  {
    id: "funnel-neck-jacket",
    name: "Leather funnel-neck jacket",
    maker: "COS",
    category: "Wardrobe",
    price: null,
    href: "https://www.cos.com/en-ca/women/womenswear/coatsjackets/jackets/funnelneck/product/leather-funnel-neck-jacket-black-1350838001",
  },
  {
    id: "leather-bag",
    name: "Leather bag",
    category: "Wardrobe",
    price: null,
  },
];
