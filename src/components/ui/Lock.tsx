export default function Lock({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={(size * 22) / 18}
      viewBox="0 0 18 22"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M4.4 9V6.1a4.6 4.6 0 0 1 9.2 0V9"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <rect
        x="1.1"
        y="9"
        width="15.8"
        height="11.9"
        rx="2.4"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <circle cx="9" cy="14.9" r="1.5" fill="currentColor" />
    </svg>
  );
}
