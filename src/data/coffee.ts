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
        lat: 45.496,
        lng: -73.5797,
      },
      {
        name: "Cadence Café",
        area: "Chinatown",
        photo: "/coffee/cadence.webp",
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
        lat: 43.6541,
        lng: -79.4245,
      },
      {
        name: "Wu Wei Coffee",
        area: "Kensington Market",
        photo: "/coffee/wu-wei.webp",
        lat: 43.654,
        lng: -79.401,
      },
      {
        name: "Matcha Haus",
        area: "Bathurst & Dundas",
        photo: "/coffee/matcha-haus.webp",
        lat: 43.6527,
        lng: -79.4048,
      },
      {
        name: "Matcha Haus — Leslieville",
        area: "Leslieville",
        photo: "/coffee/matcha-haus.webp",
        lat: 43.6595,
        lng: -79.3434,
      },
      {
        name: "Matcha Haus — First Canadian Place",
        area: "Financial District, in the PATH",
        photo: "/coffee/matcha-haus.webp",
        lat: 43.6487,
        lng: -79.3817,
      },
    ],
  },
  {
    key: "newyork",
    name: "New York",
    shops: [
      {
        name: "Verse",
        area: "Astoria",
        photo: "/coffee/verse.webp",
        lat: 40.7718,
        lng: -73.9232,
      },
      {
        name: "Kettl — Sen Mon Ten",
        area: "Greenpoint",
        photo: "/coffee/kettl.webp",
        lat: 40.7246,
        lng: -73.957,
      },
      {
        name: "Rhythm Zero — Greenpoint",
        area: "Greenpoint",
        photo: "/coffee/rhythm-zero.webp",
        lat: 40.7297,
        lng: -73.9587,
      },
      {
        name: "Rhythm Zero — Williamsburg",
        area: "Williamsburg",
        photo: "/coffee/rhythm-zero.webp",
        lat: 40.7185,
        lng: -73.9545,
      },
      {
        name: "Rhythm Zero — West Village",
        area: "West Village",
        photo: "/coffee/rhythm-zero.webp",
        lat: 40.733,
        lng: -74.0037,
      },
      {
        name: "Ginvee Matcha",
        area: "Long Island City",
        photo: "/coffee/ginvee.webp",
        note: "closed for now",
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
