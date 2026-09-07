export type BrandPiece = {
  label: string;
  /** Placeholder height in px at the design's 1512 frame. */
  h: number;
  note?: string;
};

/**
 * Bottom-aligned run of placeholders from the brand project layout
 * (Figma node 410:468). Heights are the designed ones; the row scrolls
 * horizontally and every box is an image slot.
 */
export const brandPieces: BrandPiece[] = [
  { label: "Identity — mark studies", h: 206, note: "2026" },
  { label: "Editorial system", h: 300, note: "2025" },
  { label: "Type specimen", h: 153, note: "2025" },
  { label: "Packaging", h: 259, note: "2024" },
  { label: "Motion frames", h: 193, note: "2026" },
  { label: "Poster series", h: 300, note: "2024" },
  { label: "Wordmark", h: 206, note: "2025" },
  { label: "Colour studies", h: 244, note: "2026" },
  { label: "Signage", h: 178, note: "2024" },
  { label: "Iconography", h: 224, note: "2025" },
  { label: "Merch", h: 268, note: "2024" },
  { label: "Exhibition graphics", h: 186, note: "2026" },
  { label: "Brand guidelines", h: 300, note: "2025" },
  { label: "Illustration", h: 212, note: "2024" },
];
