import { site } from "@/data/site";
import styles from "./shell.module.css";

/**
 * The sign-off.
 *
 * The page used to end on white space and the nav bar, which told a
 * visitor who had read the whole thing nothing about what to do next.
 * One line: how to reach her, and the two places worth going.
 */
export default function SiteFooter() {
  /* Resume is a file rather than a place, and the email is already the
     sign-off — so the run beside it is the two that are neither. */
  const links = site.links.filter((l) => l.label === "Linkedin" || l.label === "Resume");

  return (
    <footer className={styles.signoff}>
      <p className={`${styles.signoffSay} bit`}>
        Say hi
        <span className={styles.signoffArrow} aria-hidden="true">
          →
        </span>
        <a className={styles.signoffMail} href={`mailto:${site.email}`}>
          {site.email}
        </a>
      </p>

      <p className={`${styles.signoffLinks} bit`}>
        {links.map((link) => (
          <a
            key={link.label}
            className={styles.signoffLink}
            href={link.href}
            target={link.href.startsWith("http") ? "_blank" : undefined}
            rel={link.href.startsWith("http") ? "noreferrer" : undefined}
          >
            {link.label === "Linkedin" ? "LinkedIn" : link.label}
          </a>
        ))}
        {site.location ? (
          <span className={styles.signoffWhere}>{site.location}</span>
        ) : null}
      </p>
    </footer>
  );
}
