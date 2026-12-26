/**
 * The Art Institute of Chicago's public API, asked for what a wall needs.
 * It is open and needs no key; it allows 60 requests a minute, and each
 * kind of work takes five. https://api.artic.edu/docs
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
/** How far apart two shapes can be and still be the same thing. */
const ALIKE = 0.2;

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

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

/** Markup to plain words. Only ever shown as text, never as HTML. */
function plain(html: string) {
  return html
    .replace(/<\/p>|<br\s*\/?>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&(?:#(\d{1,6})|(\w+));/g, (all, code, name) =>
      code ? String.fromCodePoint(Number(code)) : (ENTITIES[name] ?? all),
    )
    .replace(/\s+/g, " ")
    .trim();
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
 * A record can list several sizes: the panel, its frame, the base, each
 * half of a pair. The first is the work itself, so it wins as long as it
 * is about the shape of the photograph; if not, the listed size closest
 * to that shape does. The width then follows the photograph, so nothing
 * is stretched to fit a measurement.
 *
 * A sculpture is photographed with air round it, so its shape says
 * nothing, and it always goes by the first height.
 */
export function sizeOf(raw: Raw, kind: Kind): { w: number; h: number } | null {
  const pw = raw.thumbnail?.width;
  const ph = raw.thumbnail?.height;
  if (!pw || !ph) return null;
  const shape = pw / ph;
  /* "207.5 × 308.1 cm (81 3/4 × 121 1/4 in.)": height first. */
  const written = [
    ...(raw.dimensions ?? "").matchAll(
      /([\d.]+)\s*[×x]\s*([\d.]+)(?:\s*[×x]\s*[\d.]+)?\s*cm/g,
    ),
  ].map((m) => ({ h: Number(m[1]), w: Number(m[2]) }));
  /* The listed sizes are cut to whole centimetres; the written ones are
     not, so where the two agree the written one is used. */
  const listed = (raw.dimensions_detail ?? []).flatMap((d) =>
    d.height && d.width
      ? [
          written.find((s) => Math.abs(s.h - d.height!) < 1) ?? {
            w: d.width,
            h: d.height,
          },
        ]
      : [],
  );
  const sizes = listed.length ? listed : written;
  if (!sizes.length) return null;
  if (kind === "Sculpture") return { h: sizes[0].h, w: sizes[0].h * shape };

  const off = (s: { w: number; h: number }) =>
    Math.abs(Math.log(s.w / s.h / shape));
  const best =
    off(sizes[0]) < ALIKE
      ? sizes[0]
      : [...sizes].sort((a, b) => off(a) - off(b))[0];
  /* Photographed in a shape that is not its own: a detail of a long
     scroll, or one panel of several. It would hang at the wrong size. */
  return off(best) < ALIKE ? { h: best.h, w: best.h * shape } : null;
}

export function toWork(raw: Raw, kind: Kind): Work | null {
  const size = sizeOf(raw, kind);
  if (!size || !raw.image_id || raw.date_start == null) return null;
  if (size.h > TALLEST || size.h < 8 || size.w > 700) return null;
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

/** Every room of one kind, from the museum. An empty room is left out. */
export async function askMuseum(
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

/**
 * The same, from this site's own copy (/api/gallery), or straight from
 * the museum if that does not answer: its API is open to any page.
 */
export async function fetchRooms(kind: Kind, signal: AbortSignal) {
  try {
    const res = await fetch(`/api/gallery/${kind.toLowerCase()}`, { signal });
    if (res.ok) return (await res.json()) as Hung[];
  } catch {
    signal.throwIfAborted();
  }
  return askMuseum(kind, signal);
}
