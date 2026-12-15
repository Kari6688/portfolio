import type { Gift } from "./gifts";

/**
 * Day 15: wishlist for 2027, the things Karima wants next.
 *
 * Same shape as day 14's favourites (src/data/gifts.ts) and shown by the
 * same page. Names, brands and links come from the Wishlist tab of her
 * Notion list (tracking parameters stripped). Photos are cut-outs in
 * /public/gifts; one without `image` shows a plain placeholder.
 *
 * Prices are list prices in USD from each shop's US page, checked
 * 15 Dec 2026 (the keyboard is the base switch option). The scarf is
 * sold out online with no price showing, so it stays null and the
 * total says one price is still to come.
 */
export const wishes: Gift[] = [
  {
    id: "triangle-scarf",
    name: "Small cashmere triangle scarf",
    maker: "Aritzia",
    category: "Wardrobe",
    price: null,
    href: "https://www.aritzia.com/us/en/product/essential-cashmere-key-small-triangle-scarf/129313.html?color=4425",
    image: "/gifts/triangle-scarf.webp",
  },
  {
    id: "honeysuckle-candle",
    name: "Honeysuckle candle",
    maker: "Loewe",
    category: "Home",
    price: 160,
    href: "https://www.perfumesloewe.com/int/en_US/home-scents/honeysuckle/honeysuckle-candle-LWCandleHoneysuckle.html",
    image: "/gifts/honeysuckle-candle-sm.webp",
  },
  {
    id: "apron-loafers",
    name: "Arthur apron loafers",
    maker: "Aeyde",
    category: "Wardrobe",
    price: 575,
    href: "https://www.ssense.com/en-us/women/product/aeyde/brown-arthur-apron-loafers/19505521",
    image: "/gifts/loafers.webp",
  },
  {
    id: "node75-keyboard",
    name: "Node75 low-profile keyboard",
    maker: "NuPhy",
    category: "Everyday",
    price: 99.95,
    href: "https://nuphy.com/products/nuphy-node-series-low-profile?variant=68441411321965",
    image: "/gifts/node75-keyboard.webp",
  },
  {
    id: "tomato-candle",
    name: "Heirloom tomato candle",
    maker: "Flamingo Estate",
    category: "Home",
    price: 68,
    href: "https://flamingoestate.com/products/roma-heirloom-tomato-soy-wax-candle",
    image: "/gifts/tomato-candle-sm.webp",
  },
  {
    id: "funnel-neck-jacket",
    name: "Leather funnel-neck jacket",
    maker: "COS",
    category: "Wardrobe",
    price: 799,
    href: "https://www.cos.com/en-ca/women/womenswear/coatsjackets/jackets/funnelneck/product/leather-funnel-neck-jacket-black-1350838001",
    image: "/gifts/black-leather-jacket.webp",
  },
];
