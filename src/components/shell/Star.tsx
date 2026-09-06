/** The ✦ that sits before the wordmark. */
export default function Star({ size = 6 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 6 6"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M3 0c.22 1.5.5 2.28 1.28 2.72C3.5 3.16 3.22 3.94 3 6c-.22-2.06-.5-2.84-1.28-3.28C2.5 2.28 2.78 1.5 3 0Z"
        fill="currentColor"
      />
      <path
        d="M0 3c1.5-.22 2.28-.5 2.72-1.28C3.16 2.5 3.94 2.78 6 3c-2.06.22-2.84.5-3.28 1.28C2.28 3.5 1.5 3.22 0 3Z"
        fill="currentColor"
      />
    </svg>
  );
}
