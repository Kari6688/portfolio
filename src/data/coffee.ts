import maps from "./coffee-maps.json";

/**
 * Coffee, by city — the shops worth crossing town for.
 *
 * The maps themselves are baked by scripts/build-city-maps.mjs, which
 * writes the image and the bounds it was drawn to (coffee-maps.json). A
 * pin is placed by projecting its latitude and longitude into those same
 * bounds, so a shop only has to be written down once, here, and it lands
 * on the right corner of the right street.
 *
 * A shop outside the drawn area is not dropped: it sits on the edge
 * nearest to it with an arrow pointing the way, the way a paper map
 * says "the good place is further up the road".
 */
export type Shop = {
  name: string;
  /** The neighbourhood, which is how anyone gives directions. */
  area: string;
  /** A line or two on why — shown under the photo when the pin is open. */
  note?: string;
  /** The photo beside the map, from /public (e.g. "/coffee/three-dots.webp"). */
  photo?: string;
  /** Their site or a map link; the name becomes a link when there is one. */
  url?: string;
  lat: number;
  lng: number;
};

export type CityKey = keyof typeof maps;

export type City = {
  key: CityKey;
  name: string;
  /**
   * A factor on the drawn map's height, 1 by default. The three maps
   * are baked at whatever shape their city is, and one of them can
   * want a little taken off to sit level with the rest.
   */
  squash?: number;
  shops: Shop[];
};

/*
  Karima's list. Coordinates are read off the street address rather
  than geocoded — the build has no network — so a pin is on the right
  block, and a pin that looks a door or two out is worth a right-click
  in Google Maps and a correction here.
*/
export const cities: City[] = [
  {
    key: "montreal",
    name: "Montréal",
    shops: [
      {
        name: "Matcha Zanmai",
        area: "Downtown",
        photo: "/coffee/matcha-zanmai.webp",
        url: "https://www.google.com/maps/search/?api=1&query=Matcha+Zanmai+1428+Rue+Mackay+Montreal",
        lat: 45.496,
        lng: -73.5797,
      },
      {
        name: "Cadence Café",
        area: "Chinatown",
        photo: "/coffee/cadence.webp",
        url: "https://www.google.com/maps/search/?api=1&query=Cadence+Cafe+990+Rue+Saint-Urbain+Montreal",
        lat: 45.5078,
        lng: -73.5601,
      },
    ],
  },
  {
    key: "toronto",
    name: "Toronto",
    shops: [
      {
        name: "Three Dots Coffee Lab",
        area: "Little Italy",
        photo: "/coffee/three-dots.webp",
        url: "https://www.google.com/maps/search/?api=1&query=Three+Dots+Coffee+Lab+865+College+St+Toronto",
        lat: 43.6541,
        lng: -79.4245,
      },
      {
        name: "Wu Wei Coffee",
        area: "Kensington Market",
        photo: "/coffee/wu-wei.webp",
        url: "https://www.google.com/maps/search/?api=1&query=Wu+Wei+Coffee+44+Kensington+Ave+Toronto",
        lat: 43.654,
        lng: -79.401,
      },
      {
        name: "Matcha Haus",
        area: "Bathurst & Dundas",
        photo: "/coffee/matcha-haus.webp",
        url: "https://www.google.com/maps/search/?api=1&query=Matcha+Haus+324+Bathurst+St+Toronto",
        lat: 43.6527,
        lng: -79.4048,
      },
    ],
  },
  {
    key: "newyork",
    name: "New York",
    /* Two per cent off the drawn height: the only portrait map of the
       three, and the one that reaches the bottom of the window first. */
    squash: 0.98,
    shops: [
      {
        name: "Verse",
        area: "Astoria",
        photo: "/coffee/verse.webp",
        url: "https://www.google.com/maps/search/?api=1&query=Verse+28-13+Astoria+Blvd+Queens+NY",
        lat: 40.7718,
        lng: -73.9232,
      },
      {
        name: "Kettl — Sen Mon Ten",
        area: "Greenpoint",
        photo: "/coffee/kettl.webp",
        url: "https://www.google.com/maps/search/?api=1&query=Kettl+Matcha+Sen+Mon+Ten+38+Norman+Ave+Brooklyn+NY",
        lat: 40.7246,
        lng: -73.957,
      },
      {
        name: "Rhythm Zero",
        area: "Greenpoint",
        photo: "/coffee/rhythm-zero.webp",
        url: "https://www.google.com/maps/search/?api=1&query=Rhythm+Zero+32+Kent+St+Brooklyn+NY",
        lat: 40.7297,
        lng: -73.9587,
      },
      {
        name: "Maru Coffee",
        area: "Williamsburg",
        photo: "/coffee/maru.webp",
        url: "https://www.google.com/maps/search/?api=1&query=Maru+Coffee+320+Wythe+Ave+Brooklyn+NY",
        lat: 40.7133,
        lng: -73.9664,
      },
      {
        name: "Ginvee Matcha",
        area: "Long Island City",
        photo: "/coffee/ginvee.webp",
        url: "https://www.google.com/maps/search/?api=1&query=Ginvee+Matcha+27-21+Jackson+Ave+Long+Island+City+NY",
        lat: 40.7465,
        lng: -73.944,
      },
    ],
  },
];

/* ---------------------------------------------------------- projection */
const mercX = (lng: number) => (lng + 180) / 360;
const mercY = (lat: number) => {
  const r = (lat * Math.PI) / 180;
  return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2;
};

export const mapFor = (key: CityKey) => maps[key];

/**
 * Where a shop falls on its city's map, as fractions of the image's
 * width and height. Values outside 0–1 are off the drawn area.
 */
export function project(key: CityKey, lat: number, lng: number) {
  const [w, s, e, n] = maps[key].bbox;
  return {
    x: (mercX(lng) - mercX(w)) / (mercX(e) - mercX(w)),
    y: (mercY(lat) - mercY(n)) / (mercY(s) - mercY(n)),
  };
}
