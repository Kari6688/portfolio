/**
 * The ✦ that sits before — or above — the wordmark.
 *
 * Drawn as one path on a 14 unit box. It keeps `currentColor` rather than
 * the blue the file was exported with, because three places use this mark
 * at three different weights of attention: the identity wants it in the
 * accent, the command menu and the case study bar want it in ink beside
 * their own type.
 */
export default function Star({ size = 14 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 14 14"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M6.63542 14C6.50174 13.2101 6.14931 12.3594 5.57812 11.4479C5.00694 10.5243 4.19271 9.66753 3.13542 8.8776C2.09028 8.08767 1.04514 7.58333 0 7.36458V6.59896C1.03299 6.3559 2.02344 5.90625 2.97135 5.25C3.93142 4.5816 4.73351 3.77951 5.3776 2.84375C6.03385 1.88368 6.45312 0.935763 6.63542 0H7.40104C7.51042 0.607638 7.72917 1.23351 8.05729 1.8776C8.38542 2.50955 8.80469 3.11719 9.3151 3.70052C9.83767 4.2717 10.421 4.78819 11.0651 5.25C12.0252 5.93055 13.0035 6.38021 14 6.59896V7.36458C13.3316 7.49826 12.6389 7.7717 11.9219 8.1849C11.217 8.59809 10.5608 9.09028 9.95312 9.66146C9.34549 10.2205 8.84722 10.8099 8.45833 11.4297C7.88715 12.3411 7.53472 13.1979 7.40104 14H6.63542Z"
        fill="currentColor"
      />
    </svg>
  );
}
