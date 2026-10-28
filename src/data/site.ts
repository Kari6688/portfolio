export const site = {
  name: "Karima Afghoul",
  role: ["Visual & interaction designer", "designing for craft, thinking for the business"],
  email: "karima.afghoul@gmail.com",
  headline: ["Designing with", "intention."],
  /* Under the tagline: where she is now, rather than a list of logos. */
  now: "Currently designing at Super.com",
  /* Shown in the footer, after the links. */
  location: "Toronto · EST",
  links: [
    { label: "Linkedin", href: "https://www.linkedin.com/in/karima-afghoul/" },
    { label: "X", href: "https://x.com/" },
    { label: "Resume", href: "/resume.pdf" },
    { label: "Email", href: "mailto:karima.afghoul@gmail.com" },
  ],
  colophon: {
    title: "Colophon",
    rows: [
      ["Fonts", "PP NeueBit"],
      ["", "PP Cirka"],
      ["", "PP Neue Montreal"],
      ["Built with", "Next.js"],
    ] as const,
  },
} as const;
