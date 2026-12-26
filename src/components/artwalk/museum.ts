/**
 * The Art Institute of Chicago's public API, asked for what a wall needs.
 *
 * Straight from the browser: the API is open, needs no key and counts
 * requests per visitor (60 a minute), and a visit here makes five for
 * each kind of work.
 * https://api.artic.edu/docs
 */
export type Kind = "Painting" | "Sculpture";

export type Work = {
  id: number;
  title: string;
  artist: string;
  date: string;
  year: number;
  place: string;
  medium: string;
  /** What the museum wrote about it, as plain text. May be empty. */
  text: string;
  image: string;
  alt: string;
  /** A few pixels of the picture, to stand in while it loads. */
  blur: string | null;
  /** Its size on the wall, in centimetres. */
  w: number;
  h: number;
};

export type Room = {
  id: string;
  from: number;
  to: number;
  /** What the wall says at the way in, for each kind of work. */
  says: Record<Kind, { title: string; text: string }>;
};

export const ROOMS: Room[] = [
  {
    id: "gold",
    from: 1200,
    to: 1499,
    says: {
      Painting: {
        title: "Gold and candlelight",
        text: "In Europe most pictures were made for churches. Gold leaf caught the candles and stood in for heaven, and the biggest figure was the holiest, not the nearest.",
      },
      Sculpture: {
        title: "Saints in wood and stone",
        text: "In Europe carvers worked mostly for churches, and their figures were painted in bright colours. The bare wood and stone is what time left.",
      },
    },
  },
  {
    id: "shadow",
    from: 1500,
    to: 1699,
    says: {
      Painting: {
        title: "Depth and shadow",
        text: "Oil paint dries slowly enough to blend. Perspective opened a room behind the wall, and by the 1600s one strong light did the storytelling.",
      },
      Sculpture: {
        title: "Made to walk around",
        text: "Bronze is strong enough for an arm to reach out without snapping. Sculptors started making figures with no single front, so you had to move to see them.",
      },
    },
  },
  {
    id: "court",
    from: 1700,
    to: 1849,
    says: {
      Painting: {
        title: "Courts, heroes, weather",
        text: "First pleasure, then virtue, then storms. Art went from the salon to the heroes of ancient Rome and out into the landscape, all in 150 years.",
      },
      Sculpture: {
        title: "White marble",
        text: "Roman statues were being dug up and everyone wanted one. Smooth white marble was the fashion, for gods, heroes and portraits alike.",
      },
    },
  },
  {
    id: "outside",
    from: 1850,
    to: 1885,
    says: {
      Painting: {
        title: "Out of the studio",
        text: "Paint now came in tubes, so painters could carry it outside. They went after the light of one moment and left the brushstrokes showing.",
      },
      Sculpture: {
        title: "Caught moving",
        text: "Clay keeps every thumbprint, and bronze keeps the clay. Sculptors stopped smoothing them away and went for a body in motion, not a pose.",
      },
    },
  },
  {
    id: "colour",
    from: 1886,
    to: 1930,
    says: {
      Painting: {
        title: "Colour lets go",
        text: "A tree could be blue if the picture needed it. Colour and shape stopped describing the world and started to carry the feeling themselves.",
      },
      Sculpture: {
        title: "Down to the shape",
        text: "Sculptors began leaving things out. Some carved straight into the block with no model to copy, and a head could be nearly an egg.",
      },
    },
  },
];

const API = "https://api.artic.edu/api/v1/artworks/search";
const IIIF = "https://www.artic.edu/iiif/2";
/** The widths the museum asks people to use, so its cache can answer. */
const WIDTHS = [200, 400, 600, 843];

export const imageUrl = (id: string, width = 843) =>
  `${IIIF}/${id}/full/${width},/0/default.jpg`;
export const imageSet = (id: string) =>
  WIDTHS.map((w) => `${imageUrl(id, w)} ${w}w`).join(", ");
export const pageUrl = (id: number) => `https://www.artic.edu/artworks/${id}`;

const FIELDS = [
  "id",
  "title",
  "artist_title",
  "date_display",
  "date_start",
  "place_of_origin",
  "medium_display",
  "dimensions",
  "dimensions_detail",
  "short_description",
  "description",
  "image_id",
  "thumbnail",
];

const PER_ROOM = 12;
const PER_ARTIST = 2;
/** Taller than this and it does not hang on a wall you could stand at. */
const TALLEST = 330;

type Raw = {
  id: number;
  title?: string | null;
  artist_title?: string | null;
  date_display?: string | null;
  date_start?: number | null;
  place_of_origin?: string | null;
  medium_display?: string | null;
  dimensions?: string | null;
  dimensions_detail?:
    | { width?: number | null; height?: number | null }[]
    | null;
  short_description?: string | null;
  description?: string | null;
  image_id?: string | null;
  thumbnail?: {
    lqip?: string | null;
    width?: number | null;
    height?: number | null;
    alt_text?: string | null;
  } | null;
};

/** Markup to plain words. Parsed, never put on the page as HTML. */
function plain(html: string) {
  const doc = new DOMParser().parseFromString(
    html.replace(/<\/p>|<br\s*\/?>/gi, " "),
    "text/html",
  );
  return (doc.body.textContent ?? "").replace(/\s+/g, " ").trim();
}

/** The first few sentences: a wall label, not the catalogue. */
export function brief(text: string, max = 520) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const stop = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf(".” "));
  return stop > max * 0.4
    ? cut.slice(0, stop + 1)
    : `${cut.slice(0, cut.lastIndexOf(" "))}…`;
}

/**
 * How big it is, in centimetres.
 *
 * A record can list several sizes (the panel, the frame, each half of a
 * pair), so the one shaped most like the photograph is the one the
 * photograph is of. The width then follows the photograph, so nothing
 * is stretched to fit a measurement.
 */
export function sizeOf(raw: Raw): { w: number; h: number } | null {
  const pw = raw.thumbnail?.width;
  const ph = raw.thumbnail?.height;
  if (!pw || !ph) return null;
  const shape = pw / ph;
  const sizes = (raw.dimensions_detail ?? []).flatMap((d) =>
    d.width && d.height ? [{ w: d.width, h: d.height }] : [],
  );
  /* "207.5 × 308.1 cm (81 3/4 × 121 1/4 in.)": height first. */
  for (const m of (raw.dimensions ?? "").matchAll(
    /([\d.]+)\s*[×x]\s*([\d.]+)(?:\s*[×x]\s*[\d.]+)?\s*cm/g,
  ))
    sizes.push({ h: Number(m[1]), w: Number(m[2]) });
  const off = (s: { w: number; h: number }) =>
    Math.abs(Math.log(s.w / s.h / shape));
  const best = sizes
    .filter((s) => s.w > 0 && s.h > 0)
    .sort((a, b) => off(a) - off(b))[0];
  if (!best) return null;
  return { h: best.h, w: best.h * shape };
}

export function toWork(raw: Raw, kind: Kind): Work | null {
  const size = sizeOf(raw);
  if (!size || !raw.image_id || raw.date_start == null) return null;
  if (size.h > TALLEST || size.h < 8 || size.w > 700) return null;
  /* A canvas photographed in a shape that is not its own is a detail, or
     one panel of several, and would hang at the wrong size. */
  if (kind === "Painting") {
    const listed = (raw.dimensions_detail ?? []).find(
      (d) => d.height === size.h && d.width,
    );
    if (listed?.width && Math.abs(Math.log(listed.width / size.w)) > 0.3)
      return null;
  }
  return {
    id: raw.id,
    title: raw.title?.trim() || "Untitled",
    artist: raw.artist_title?.trim() || "Artist unknown",
    date: raw.date_display?.trim() || String(raw.date_start),
    year: raw.date_start,
    place: raw.place_of_origin?.trim() ?? "",
    medium: raw.medium_display?.trim() ?? "",
    text: brief(plain(raw.short_description || raw.description || "")),
    image: raw.image_id,
    alt: raw.thumbnail?.alt_text?.trim() ?? "",
    blur: raw.thumbnail?.lqip?.startsWith("data:image/")
      ? raw.thumbnail.lqip
      : null,
    ...size,
  };
}

/** The museum's best-known first, no artist taking over, then by date. */
export function hang(raws: Raw[], kind: Kind): Work[] {
  const by = new Map<string, number>();
  const picked: Work[] = [];
  for (const raw of raws) {
    const work = toWork(raw, kind);
    if (!work) continue;
    const n = by.get(work.artist) ?? 0;
    if (n >= PER_ARTIST && work.artist !== "Artist unknown") continue;
    by.set(work.artist, n + 1);
    picked.push(work);
    if (picked.length === PER_ROOM) break;
  }
  return picked.sort((a, b) => a.year - b.year);
}

async function fetchRoom(room: Room, kind: Kind, signal: AbortSignal) {
  const q = new URLSearchParams({ fields: FIELDS.join(","), limit: "60" });
  const must = "query[bool][must]";
  q.set(`${must}[0][term][is_public_domain]`, "true");
  q.set(`${must}[1][term][artwork_type_title.keyword]`, kind);
  q.set(`${must}[2][range][date_start][gte]`, String(room.from));
  q.set(`${must}[2][range][date_start][lte]`, String(room.to));
  q.set(`${must}[3][exists][field]`, "image_id");
  const res = await fetch(`${API}?${q}`, { signal });
  if (!res.ok) throw new Error(`The museum answered ${res.status}`);
  const body = (await res.json()) as { data?: Raw[] };
  return hang(body.data ?? [], kind);
}

export type Hung = { room: Room; works: Work[] };

/** Every room of one kind. A room that comes back empty is left out. */
export async function fetchRooms(
  kind: Kind,
  signal: AbortSignal,
): Promise<Hung[]> {
  const got = await Promise.allSettled(
    ROOMS.map((room) => fetchRoom(room, kind, signal)),
  );
  const rooms = got.flatMap((r, i) =>
    r.status === "fulfilled" && r.value.length
      ? [{ room: ROOMS[i], works: r.value }]
      : [],
  );
  if (!rooms.length) throw new Error("Nothing came back");
  return rooms;
}
