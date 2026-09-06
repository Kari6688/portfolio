/** The small ↳ elbow that marks a nested item throughout the Figma file. */
export default function Corner({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="6"
      height="10"
      viewBox="0 0 6 10"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M1 0.6V7.4H5.3"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeLinecap="square"
      />
      <path
        d="M3.9 6.1 5.4 7.4 3.9 8.7"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
    </svg>
  );
}
