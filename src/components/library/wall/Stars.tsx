import styles from "./wall.module.css";

const PATH = "M12 2.2l2.9 6.6 7.1.7-5.4 4.8 1.6 7L12 17.6l-6.2 3.7 1.6-7L2 9.5l7.1-.7z";

export function Star({ on = true }: { on?: boolean }) {
  return (
    <svg className={styles.star} data-on={on || undefined} viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATH} />
    </svg>
  );
}

export function Stars({ n }: { n: number }) {
  return (
    <span className={styles.stars} role="img" aria-label={`${n} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} on={i <= n} />
      ))}
    </span>
  );
}

/** The same five, to set. Pressing the one it is on takes the rating off. */
export function RateStars({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <span className={styles.stars} role="group" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          key={i}
          type="button"
          className={styles.rate}
          aria-pressed={value === i}
          aria-label={`${i} out of 5`}
          onClick={() => onChange(value === i ? 0 : i)}
        >
          <Star on={i <= value} />
        </button>
      ))}
    </span>
  );
}
