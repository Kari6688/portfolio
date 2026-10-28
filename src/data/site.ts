export const site = {
  name: "Karima Afghoul",
  role: ["Visual & interaction designer", "designing for craft, thinking for the business"],
  email: "karima.afghoul@gmail.com",
  headline: ["Designing with", "intention."],
  /* Named under the tagline, so the work has a face on it before anyone
     clicks. These are the three the site already shows: Super.com across
     the case studies, Dynamite and LŌM on the brand page. */
  clients: ["Super.com", "Dynamite", "LŌM"],
  /*
    Shown in the footer when it is set. Left empty rather than guessed:
    this is the one line here I have no source for. Fill it in — "Montréal
    · EST", say — and it appears.
  */
  location: "",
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
