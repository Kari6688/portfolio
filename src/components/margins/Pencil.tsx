/** The pencil itself, point up, in whatever colour it draws. */
export default function Pencil({ color, short }: { color: string; short?: boolean }) {
  return (
    <svg viewBox={short ? "0 0 28 84" : "0 0 28 132"} aria-hidden="true">
      {/* wood, then lead */}
      <path d="M3 38 11.600 9.500h4.800L25 38Z" fill="#ecd2a8" />
      <path d="M14 38 13 9.500h3.400L25 38Z" fill="#d9b983" />
      <path d="M11 11.500 13 4.200q1-2.400 2 0l2 7.300q-3 1.600-6 0Z" fill={color} />
      {/* six sides, three of them showing */}
      <path d="M3 37q2.700-4.500 5.500 0 5.500-5.500 11 0 2.800-4.500 5.500 0V132H3Z" fill={color} />
      <path d="M3 37q2.700-4.500 5.500 0V132H3Z" fill="#fff" opacity=".24" />
      <path d="M19.500 37q2.800-4.500 5.500 0V132h-5.500Z" fill="#000" opacity=".24" />
      <path d="M10.500 41V132" stroke="#fff" strokeWidth="1.200" opacity=".35" />
    </svg>
  );
}

export function Rubber() {
  return (
    <svg viewBox="0 0 28 132" aria-hidden="true">
      <path d="M4 30V16Q4 8 14 8t10 8v14Z" fill="#ee9d9a" />
      <path d="M18 30V9q6 1.500 6 7v14Z" fill="#c9716f" opacity=".5" />
      <path d="M3 29h22v103H3Z" fill="#f4f1ea" />
      <path d="M3 29h22v4H3ZM3 37h22v3H3Z" fill="#3a63c8" />
      <path d="M19 29h6v103h-6Z" fill="#000" opacity=".1" />
    </svg>
  );
}
