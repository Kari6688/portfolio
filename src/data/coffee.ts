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
  /** One line on why. */
  note?: string;
  lat: number;
  lng: number;
};

export type CityKey = keyof typeof maps;

export type City = {
  key: CityKey;
  name: string;
  blurb: string;
  shops: Shop[];
};

/*
  TODO(karima): stand-ins. These are well-known shops so the maps have
  something real on them — swap in your own list (name, neighbourhood,
  a line on why, and the coordinates from a right-click in Google Maps).
*/
export const cities: City[] = [
  {
    key: "montreal",
    name: "Montréal",
    blurb:
      "where I learned that a café can be a whole afternoon. these are the ones I still plan a trip around:",
    shops: [
      {
        name: "Café Olimpico",
        area: "Mile End",
        note: "standing room only, and worth it",
        lat: 45.5232,
        lng: -73.6005,
      },
      {
        name: "Pikolo Espresso Bar",
        area: "Milton-Parc",
        note: "the smallest room with the best cortado",
        lat: 45.5096,
        lng: -73.5755,
      },
      {
        name: "Café Névé",
        area: "Plateau",
        lat: 45.5196,
        lng: -73.5788,
      },
      {
        name: "Café Myriade",
        area: "Downtown",
        lat: 45.4968,
        lng: -73.5779,
      },
      {
        name: "Crew Collective & Café",
        area: "Old Montréal",
        note: "an old bank hall, very good light",
        lat: 45.5017,
        lng: -73.5582,
      },
    ],
  },
  {
    key: "toronto",
    name: "Toronto",
    blurb:
      "home base. the list I give anyone visiting, roughly in the order I'd walk them:",
    shops: [
      {
        name: "Sam James Coffee Bar",
        area: "Harbord Village",
        lat: 43.6614,
        lng: -79.4183,
      },
      {
        name: "Dark Horse Espresso",
        area: "Chinatown",
        lat: 43.65,
        lng: -79.397,
      },
      {
        name: "Neo Coffee Bar",
        area: "St. Lawrence",
        note: "a matcha roll with the flat white",
        lat: 43.6522,
        lng: -79.37,
      },
      {
        name: "Rooster Coffee House",
        area: "Riverdale",
        note: "the view of the skyline from the park across the road",
        lat: 43.6705,
        lng: -79.353,
      },
      {
        name: "Boxcar Social",
        area: "Summerhill",
        lat: 43.6827,
        lng: -79.3913,
      },
    ],
  },
  {
    key: "newyork",
    name: "New York",
    blurb:
      "a city with a coffee shop on every corner and only a handful I'd cross a borough for:",
    shops: [
      {
        name: "Abraço",
        area: "East Village",
        note: "the olive oil cake",
        lat: 40.7267,
        lng: -73.9856,
      },
      {
        name: "La Cabra",
        area: "NoHo",
        lat: 40.7245,
        lng: -73.9958,
      },
      {
        name: "Ninth Street Espresso",
        area: "Chelsea Market",
        lat: 40.7424,
        lng: -74.006,
      },
      {
        name: "Devoción",
        area: "Williamsburg",
        note: "a greenhouse with a roaster in it",
        lat: 40.716,
        lng: -73.9645,
      },
      {
        name: "Sey Coffee",
        area: "Bushwick",
        lat: 40.7053,
        lng: -73.933,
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
