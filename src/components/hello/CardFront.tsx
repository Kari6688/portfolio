import { site } from "@/data/site";
import styles from "./card.module.css";

/** The blue side: her name, as wide as the card, and who it is for. */
export default function CardFront({ company }: { company: string }) {
  return (
    <>
      <p className={styles.to}>For {company}</p>
      <p className={styles.hint}>(Work on the back)</p>
      <p className={styles.name}>{site.name}</p>
    </>
  );
}
