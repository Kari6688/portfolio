export type Art = "mug" | "notebook" | "candle" | "headphones" | "books" | "pen" | "plant" | "camera";

/**
 * Stand-in drawings for the objects, flat and a little soft, until the
 * real ones are photographed. Each sits in a 100×100 box with its own
 * shadow on the paper, so it reads as set down rather than printed on.
 */
const INK = "#1c1a17";

function Shadow({ cx = 50, cy = 82, rx = 26 }: { cx?: number; cy?: number; rx?: number }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry={rx * 0.16} fill="rgba(40,28,14,0.16)" />;
}

const DRAWINGS: Record<Art, React.ReactNode> = {
  mug: (
    <>
      <Shadow rx={24} />
      <path d="M66 44c9 0 11 4 11 9s-4 10-12 10" fill="none" stroke="#e9e2d6" strokeWidth={5} strokeLinecap="round" />
      <path d="M28 36h40v36a10 10 0 0 1-10 10H38a10 10 0 0 1-10-10z" fill="#e9e2d6" />
      <path d="M28 36h40v8H28z" fill="#5a3b26" opacity={0.9} />
      <ellipse cx={48} cy={36} rx={20} ry={4} fill="#3a2518" />
      <path d="M28 52c8 3 32 3 40 0" stroke="#d7cdbd" strokeWidth={1.4} fill="none" />
      <path d="M42 28c-3-4 3-6 0-10M52 28c-3-4 3-6 0-10" stroke="#bdb3a5" strokeWidth={1.6} fill="none" strokeLinecap="round" />
    </>
  ),
  notebook: (
    <>
      <Shadow rx={26} />
      <g transform="rotate(-6 50 52)">
        <rect x={28} y={22} width={44} height={58} rx={3} fill="#2b2b2b" />
        <rect x={28} y={22} width={5} height={58} fill="#1a1a1a" />
        <rect x={64} y={22} width={3} height={58} fill="#c43b2f" />
        <rect x={40} y={34} width={20} height={9} rx={1} fill="#efe9dd" />
        <path d="M43 38h14" stroke={INK} strokeWidth={1} opacity={0.5} />
      </g>
    </>
  ),
  candle: (
    <>
      <Shadow rx={22} />
      <rect x={30} y={50} width={40} height={26} rx={4} fill="#b9bcbf" />
      <rect x={30} y={50} width={40} height={5} fill="#d6d8da" />
      <rect x={36} y={60} width={28} height={10} rx={1} fill="#f2ede4" />
      <path d="M40 65h20" stroke={INK} strokeWidth={1} opacity={0.4} />
      <ellipse cx={50} cy={50} rx={20} ry={3.6} fill="#efe6d4" />
      <path d="M50 49v-6" stroke={INK} strokeWidth={1.2} />
      <path d="M50 30c5 6 5 10 0 13c-5-3-5-7 0-13z" fill="#f2a93b" />
      <path d="M50 35c2 3 2 5 0 7c-2-2-2-4 0-7z" fill="#fff4c9" />
    </>
  ),
  headphones: (
    <>
      <Shadow rx={28} />
      <path d="M26 58V48a24 24 0 0 1 48 0v10" fill="none" stroke="#3b3b3d" strokeWidth={5} strokeLinecap="round" />
      <rect x={18} y={52} width={16} height={24} rx={7} fill="#4a4a4d" />
      <rect x={66} y={52} width={16} height={24} rx={7} fill="#4a4a4d" />
      <rect x={30} y={55} width={6} height={18} rx={3} fill="#2a2a2c" />
      <rect x={64} y={55} width={6} height={18} rx={3} fill="#2a2a2c" />
    </>
  ),
  books: (
    <>
      <Shadow rx={30} />
      <rect x={22} y={64} width={56} height={12} rx={1.5} fill="#2f5d8c" />
      <rect x={22} y={64} width={56} height={2.5} fill="#244a70" />
      <path d="M30 70h22" stroke="#e9e2d6" strokeWidth={1.4} />
      <rect x={27} y={52} width={48} height={12} rx={1.5} fill="#e4b04a" />
      <rect x={70} y={52} width={5} height={12} fill="#f5efe3" />
      <path d="M33 58h18" stroke={INK} strokeWidth={1.4} opacity={0.7} />
      <rect x={25} y={40} width={44} height={12} rx={1.5} fill="#c9573f" />
      <rect x={64} y={40} width={5} height={12} fill="#f5efe3" />
      <path d="M31 46h16" stroke="#f5efe3" strokeWidth={1.4} />
    </>
  ),
  pen: (
    <>
      <Shadow rx={30} cy={78} />
      <g transform="rotate(-38 50 52)">
        <rect x={14} y={47} width={60} height={10} rx={5} fill="#1f3a5a" />
        <rect x={50} y={47} width={3} height={10} fill="#c8a24a" />
        <path d="M74 47l14 5-14 5z" fill="#c8a24a" />
        <rect x={22} y={44} width={24} height={2.5} rx={1.2} fill="#c8a24a" />
      </g>
    </>
  ),
  plant: (
    <>
      <Shadow rx={20} />
      <path d="M50 52C40 44 30 44 24 36c10-2 20 2 26 16z" fill="#4e8a55" />
      <path d="M50 52c8-10 18-12 26-10c-6 8-14 12-26 10z" fill="#5f9e63" />
      <path d="M50 54c-2-12 2-22 8-30c4 10 0 22-8 30z" fill="#3f7a48" />
      <path d="M50 54c-6-6-8-14-6-22c8 6 8 14 6 22z" fill="#6aa86b" />
      <path d="M34 56h32l-4 22a4 4 0 0 1-4 3H42a4 4 0 0 1-4-3z" fill="#c9714a" />
      <rect x={32} y={54} width={36} height={6} rx={1.5} fill="#d9825a" />
    </>
  ),
  camera: (
    <>
      <Shadow rx={30} />
      <rect x={20} y={38} width={60} height={36} rx={5} fill="#d9d5cd" />
      <rect x={20} y={48} width={60} height={20} fill="#2b2b2b" />
      <rect x={26} y={32} width={14} height={7} rx={1.5} fill="#bdb8ae" />
      <rect x={60} y={33} width={10} height={6} rx={1.5} fill="#2b2b2b" />
      <circle cx={50} cy={57} r={13} fill="#3a3a3a" />
      <circle cx={50} cy={57} r={9} fill="#1a1a1a" />
      <circle cx={47} cy={54} r={2.6} fill="#ffffff" opacity={0.35} />
      <rect x={66} y={42} width={8} height={4} rx={1} fill="#7d8790" />
    </>
  ),
};

export default function GiftArt({ art, image, alt = "" }: { art: Art; image?: string; alt?: string }) {
  if (image) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={image} alt={alt} draggable={false} style={{ width: "100%", height: "100%", objectFit: "contain" }} />;
  }
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" role={alt ? "img" : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true}>
      {DRAWINGS[art]}
    </svg>
  );
}
