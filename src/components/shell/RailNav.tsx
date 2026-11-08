"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { site } from "@/data/site";
import AnnotationToggle from "./AnnotationToggle";
import ContactLink from "./ContactLink";
import styles from "./shell.module.css";

/* Two places, not three. The kitchen is still a page and the command
   menu and the bar still go there — it is only off this list, because
   what it holds is not finished enough to be offered beside the work. */
const PAGES = [
  { label: "Work", href: "/" },
  { label: "About", href: "/about" },
  /* The kitchen under the name the design gives it. Nothing in it is
     finished enough to open yet, so it is listed and told so rather than
     left off — a menu that hides a thing cannot say it is coming. */
  { label: "Playground", href: "/kitchen", soon: true },
];

/* In the order the design sets them, which is the order they are written
   in the site's own data — so this is the list itself, not a copy of it. */
const CONTACT = ["Linkedin", "X", "Resume", "Email"];

/* The two that act rather than travel, and what each one does. */
const ACTIONS: Record<string, string> = {
  Resume: "Download",
  Email: "Copy email",
};

/**
 * The menu, standing open in the left margin.
 *
 * Two groups: where you can go, and how to reach her. Set from the design
 * at 587:13341 — the pages, then CONTACT as a section label over its own
 * list, with nothing else in between.
 *
 * It sits under the identity because that is the one place every layout
 * already keeps for itself on the left — a rail on the homepage and the
 * simple pages, the left half of a header on brand, the library and
 * About. Reserving a column of its own would have cost all five of them
 * width they are already using.
 *
 * It knows where it is from the route rather than from a prop, so a page
 * only has to render the identity to get its menu marked correctly.
 *
 * Below the desktop breakpoint this is not drawn at all: there the bar at
 * the foot of the window is the nav, and it is better suited to a thumb.
 */
export default function RailNav() {
  const path = usePathname();

  const current = (href: string) => {
    if (href === "/") return path === "/";
    return path === href || path.startsWith(`${href}/`);
  };

  /* The work lives at the root, so a case study is still "Work". */
  const onWork = (href: string) => href === "/" && path.startsWith("/work");

  const link = (href: string, label: string, here = false) => (
    <Link
      key={label}
      href={href}
      /* The site's own link: ink, with the underline wiping in from the
         left on hover. The page you are on wears it already. */
      className={`${styles.navItem} ${styles.railItem} bit ${
        here ? styles.navItemActive : ""
      }`}
      aria-current={here ? "page" : undefined}
    >
      {label}
    </Link>
  );

  const contact = site.links.filter((l) => CONTACT.includes(l.label));

  return (
    <nav className={styles.rail} aria-label="Primary">
      <div className={styles.railGroup}>
        {PAGES.map((item) =>
          item.soon ? (
            <span key={item.label} className={styles.railSoon}>
              <span className={`${styles.railItem} bit`}>{item.label}</span>
              <span className={`${styles.railSoonTag} bit`}>Coming soon</span>
            </span>
          ) : (
            link(item.href, item.label, current(item.href) || onWork(item.href))
          ),
        )}
      </div>

      <div className={styles.railContact}>
        {/* A rule rather than the word "Contact". The four rows under it
            are plainly ways to reach her, and the heading was spending a
            line of the margin saying what they already said. What the
            group needed was the step between it and the pages above —
            which is a line's job, not a label's. */}
        <span className={styles.railRule} aria-hidden="true" />
        <div className={styles.railGroup}>
          {contact.map((l) => {
            /* Two of these four do something other than go somewhere, and
               the word on its own does not say which. They get the badge
               the sign-off gives them — "Download" past Resume, "Copy
               email" past Email — so the menu names the action before the
               click rather than after it. */
            const action = ACTIONS[l.label];
            if (action) {
              return (
                <ContactLink
                  key={l.label}
                  label={l.label}
                  href={l.href}
                  cta={action}
                  copy={l.label === "Email" ? site.email : undefined}
                  download={l.label === "Resume"}
                  className={`${styles.railItem} bit`}
                />
              );
            }

            /* The rest are elsewhere, so none of them is a route this
               menu can be "on". */
            return (
              <a
                key={l.label}
                href={l.href}
                className={`${styles.navItem} ${styles.railItem} bit`}
                target={l.href.startsWith("mailto:") ? undefined : "_blank"}
                rel={l.href.startsWith("mailto:") ? undefined : "noreferrer"}
              >
                {l.label === "Linkedin" ? "LinkedIn" : l.label}
              </a>
            );
          })}
        </div>
      </div>

      {/* How you would like to read the thing, under where you can go and
          how to reach her. */}
      <AnnotationToggle />
    </nav>
  );
}
