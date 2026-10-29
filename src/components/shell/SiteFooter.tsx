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
      </p>

      <p className={`${styles.signoffLinks} bit`}>
        {/*
          Email sits with the rest of them rather than off on its own —
          it is one of the ways to reach her, and the arrow opposite
          points at the whole row.

          "Email" rather than the address itself: nobody reads an address
          off a screen, and what a visitor wants is it on the clipboard,
          which is what the badge offers and the click does. The href
          stays a real mailto, so a right-click or a browser without a
          clipboard still does something sensible.
        */}
        <ContactLink
          label="Email"
          href={`mailto:${site.email}`}
          cta="Copy email"
          copy={site.email}
        />
        {/*
          Named by what it does, as the email is: a resume link that says
          "Download" has told you what the click costs.

          It comes before the plain links rather than after them, which
          is not a matter of taste. The badge is parked just past its
          label, so on the last item of a row set against the right edge
          it hung 62px off the page and gave the whole document a
          sideways scroll. Ahead of them it has somewhere to sit.
        */}
        {resume ? (
          <ContactLink
            label="Resume"
            href={resume.href}
            cta="Download"
            download
          />
        ) : null}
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
      </p>
    </footer>
  );
}
