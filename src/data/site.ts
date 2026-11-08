export const site = {
  name: "Karima Afghoul",
  role: [
    "Product & interaction designer",
    "Building products from 0 to 1, with care for how they work and how they make people feel.",
  ],
  email: "karima.afghoul@gmail.com",
  headline: ["Designing with", "intention."],
  /* Under the tagline: where she is now, rather than a list of logos. */
  now: "Currently designing at Super.com",
  links: [
    { label: "Linkedin", href: "https://www.linkedin.com/in/karima-afghoul/" },
    { label: "X", href: "https://x.com/" },
    { label: "Resume", href: "/resume.pdf" },
    { label: "Email", href: "mailto:karima.afghoul@gmail.com" },
  ],
  colophon: {
    title: "Colophon",
    rows: [
      ["Fonts", "PP Mondwest"],
      ["", "PP Editorial Old"],
      ["", "PP Neue Montreal"],
      ["Built with", "Next.js"],
    ] as const,
  },
} as const;
