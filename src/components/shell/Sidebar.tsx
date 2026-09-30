import Link from "next/link";
import { site } from "@/data/site";
import ContactLink from "./ContactLink";
import Corner from "./Corner";
import styles from "./shell.module.css";

type Props = {
  /** Which top-level page is current. */
  active?: "work" | "about" | "kitchen" | "library";
  /**
   * Marks which side of the Work branch is current. The branch still opens
   * on hover rather than being pinned, so the menu reads the same on every
   * page — this only says which item is underlined once it is open.
   */
  branch?: "product" | "brand";
};

const PAGES = [
  { label: "About", href: "/about", key: "about" },
  { label: "Kitchen", href: "/kitchen", key: "kitchen" },
  { label: "Library", href: "/library", key: "library" },
] as const;

/*
  Contact links whose label names a thing rather than an action. The badge
  supplies the verb on hover — the profile links already read as "go here",
  so they stay plain.
*/
const CONTACT_CTA: Record<string, { cta: string; download?: boolean; copy?: boolean }> = {
  Resume: { cta: "Download", download: true },
  Email: { cta: "Copy email", copy: true },
};

export default function Sidebar({ active, branch }: Props) {
  return (
    <nav className={`${styles.sidebar} bit bit-14`} aria-label="Primary">
      <div className={styles.navGroup}>
        {/*
          Work and its branch share a hover target, so moving down into
          Product/Brand does not collapse the group out from under the
          pointer. The branch opens on a 0fr→1fr grid row, which is the one
          way to ease a height from nothing without measuring it.
        */}
        <div className={styles.workGroup}>
          <Link
            href="/"
            className={`${styles.navItem} ${
              active === "work" ? styles.navItemActive : ""
            }`}
          >
            Work
          </Link>

          <div className={styles.subNav}>
            <div className={styles.subNavInner}>
              <span className={styles.subItem}>
                <Corner className={styles.subItemElbow} />
                <Link
                  href="/"
                  className={`${styles.navItem} ${
                    branch === "product" ? styles.navItemActive : ""
                  }`}
                >
                  Product
                </Link>
              </span>
              <span className={styles.subItem}>
                <Corner className={styles.subItemElbow} />
                <Link
                  href="/brand"
                  className={`${styles.navItem} ${
                    branch === "brand" ? styles.navItemActive : ""
                  }`}
                >
                  Brand
                </Link>
              </span>
            </div>
          </div>
        </div>

        {PAGES.map((page) => (
          <Link
            key={page.key}
            href={page.href}
            className={`${styles.navItem} ${
              active === page.key ? styles.navItemActive : ""
            }`}
          >
            {page.label}
          </Link>
        ))}
      </div>

      <div>
        <p className={styles.contactLabel}>Contact</p>
        <div className={styles.contactList}>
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
                className={styles.navItem}
                target={link.href.startsWith("http") ? "_blank" : undefined}
                rel={link.href.startsWith("http") ? "noreferrer" : undefined}
              >
                {link.label}
              </a>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
