/**
 * Karima's own woodcuts: photographs of the prints, and of the blocks
 * they came off, shown beside the bench on day 14.
 *
 * Images live in /public/woodcut. An empty list hides the button that
 * opens them, so the bench never offers a gallery with nothing in it.
 */
export type Woodcut = {
  src: string;
  /** Pixel size of the photo, so it is laid out before it loads. */
  w: number;
  h: number;
  title: string;
  /** Year, medium, edition: whatever she writes under it. */
  note?: string;
  alt: string;
};

export const woodcuts: Woodcut[] = [];
