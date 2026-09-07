/**
 * The hand-drawn elbow that marks a nested item. Supplied as arrow.svg;
 * inlined so it inherits colour and needs no extra request.
 */
export default function Corner({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      width="7"
      height="11"
      viewBox="0 0 7 11"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M0.5 0.5C0.5 2.89697 0.727893 7.83489 1.26305 8.16965C2.66862 9.04889 4.124 9.08439 4.64261 8.99736C4.96139 8.94386 4.41791 8.27753 4.30804 7.99447C4.01078 7.22867 5.93032 8.14402 6.18982 8.31329C5.75416 9.00439 5.16999 9.51684 4.89454 9.89005C4.77315 10.0816 4.68907 10.2774 4.60077 10.1539"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
