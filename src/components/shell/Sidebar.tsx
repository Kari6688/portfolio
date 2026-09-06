import Link from "next/link";
import { site } from "@/data/site";
import Corner from "./Corner";
import styles from "./shell.module.css";

type Props = {
  /** Which top-level page is current. */
  active?: "work" | "about" | "kitchen";
  /**
   * When on a work sub-page the WORK item expands to show its two
   * branches, matching the brand project layout in the Figma.
   */
  branch?: "product" | "brand";
};

const PAGES = [
  { label: "Work", href: "/", key: "work" },
  { label: "About", href: "/about", key: "about" },
  { label: "Kitchen", href: "/kitchen", key: "kitchen" },
] as const;

export default function Sidebar({ active, branch }: Props) {
  return (
    <nav className={`${styles.sidebar} bit`} aria-label="Primary">
      <div className={styles.navGroup}>
        {PAGES.map((page) => (
          <div key={page.key}>
            <Link
              href={page.href}
              className={`${styles.navItem} ${
                active === page.key && !branch ? styles.navItemActive : ""
              }`}
            >
              {page.label}
            </Link>

            {page.key === "work" && branch ? (
              <div className={styles.subNav}>
                <span className={styles.subItem}>
                  <Corner className={styles.subItemElbow} />
                  <Link
                    href="/"
                    className={`${styles.navItem} bit-14 ${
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
                    className={`${styles.navItem} bit-14 ${
                      branch === "brand" ? styles.navItemActive : ""
                    }`}
                  >
                    Brand
                  </Link>
                </span>
              </div>
            ) : null}
          </div>
        ))}
      </div>

      <div>
        <p className={styles.contactLabel}>Contact</p>
        <div className={styles.contactList}>
          {site.links.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className={styles.navItem}
              target={link.href.startsWith("http") ? "_blank" : undefined}
              rel={link.href.startsWith("http") ? "noreferrer" : undefined}
            >
              {link.label}
            </a>
          ))}
        </div>
      </div>
    </nav>
  );
}
