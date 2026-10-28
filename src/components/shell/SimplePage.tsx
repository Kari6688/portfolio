import Identity from "./Identity";
import NavBar from "./NavBar";
import SiteFooter from "./SiteFooter";
import Colophon from "./Colophon";
import ContactLink from "./ContactLink";
import { site } from "@/data/site";
import styles from "./simple.module.css";

const CONTACT_CTA: Record<string, { cta: string; download?: boolean; copy?: boolean }> = {
  Resume: { cta: "Download", download: true },
  Email: { cta: "Copy email", copy: true },
};

/**
 * Chrome-only page for sections that are drawn in the Figma nav but do not
 * have a layout yet. Keeps every nav target and command resolving.
 */
export default function SimplePage({
  active,
  title,
  body,
  contact = false,
}: {
  active: "about" | "kitchen";
  title: string;
  body: string;
  /** The ways to reach her. They used to hang off the nav; the nav is a
   *  run of places now, and this is the page about the person. */
  contact?: boolean;
}) {
  return (
    <div className={styles.page}>
      <div className={styles.top}>
        <div className={styles.rail}>
          <Identity />
        </div>

        <div className={styles.main}>
          <h1 className={`${styles.title} display`}>{title}</h1>
          <p className={styles.body}>{body}</p>

          {contact ? (
            <div className={styles.contact}>
              <p className={`${styles.contactLabel} bit`}>Contact</p>
              <div className={`${styles.contactList} bit bit-16`}>
                {site.links.map((link) => {
                  const cta = CONTACT_CTA[link.label];
                  return cta ? (
                    <ContactLink
                      key={link.label}
                      label={link.label}
                      href={link.href}
                      cta={cta.cta}
                      download={cta.download}
                      copy={cta.copy ? site.email : undefined}
                    />
                  ) : (
                    <a
                      key={link.label}
                      href={link.href}
                      className={styles.contactItem}
                      target={link.href.startsWith("http") ? "_blank" : undefined}
                      rel={link.href.startsWith("http") ? "noreferrer" : undefined}
                    >
                      {link.label}
                    </a>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <SiteFooter />

      <div className={styles.footer}>
        <span />
        <div className={styles.footerMid}>
          <NavBar active={active} />
        </div>
        <div className={styles.footerEnd}>
          <Colophon />
        </div>
      </div>
    </div>
  );
}
