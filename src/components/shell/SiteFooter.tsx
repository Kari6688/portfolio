import { site } from "@/data/site";
import ContactLink from "./ContactLink";
import styles from "./shell.module.css";

/* Resume is a file rather than a place, and email has its own line as the
   sign-off — so the run beside it is the two that are somewhere to go. */
const PLACES = ["Linkedin", "X"];

/**
 * The sign-off.
 *
 * The page used to end on white space and the nav bar, which told a
 * visitor who had read the whole thing nothing about what to do next.
 * One line: how to reach her, and the places worth going.
 */
export default function SiteFooter() {
  const places = site.links.filter((l) => PLACES.includes(l.label));
  const resume = site.links.find((l) => l.label === "Resume");

  return (
    <footer className={styles.signoff}>
      <p className={`${styles.signoffSay} bit`}>
        Say hi
        <span className={styles.signoffArrow} aria-hidden="true">
          →
        </span>
        {/*
          "Email" rather than the address itself. The address was a line
          of small caps nobody was going to read off a screen, and what a
          visitor actually wants is it on their clipboard — which is what
          the badge offers and the click does. The href stays a real
          mailto, so a right-click or a browser without a clipboard still
          does something sensible.
        */}
        <ContactLink
          label="Email"
          href={`mailto:${site.email}`}
          cta="Copy email"
          copy={site.email}
        />
      </p>

      <p className={`${styles.signoffLinks} bit`}>
        {places.map((link) => (
          <a
            key={link.label}
            className={styles.signoffLink}
            href={link.href}
            target="_blank"
            rel="noreferrer"
          >
            {link.label === "Linkedin" ? "LinkedIn" : link.label}
          </a>
        ))}
        {resume ? (
          <a className={styles.signoffLink} href={resume.href} download>
            Resume
          </a>
        ) : null}
        {site.location ? (
          <span className={styles.signoffWhere}>{site.location}</span>
        ) : null}
      </p>
    </footer>
  );
}
