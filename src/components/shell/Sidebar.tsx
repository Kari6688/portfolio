import Link from "next/link";
import { site } from "@/data/site";
import Corner from "./Corner";
import styles from "./shell.module.css";

type Props = {
  /** Which top-level page is current. */
  active?: "work" | "about" | "kitchen";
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
] as const;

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
