export const site = {
  name: "Karima Afghoul",
  role: ["Visual & interaction designer", "designing for craft, thinking for the business"],
  email: "karima.afghoul@gmail.com",
  headline: ["Designing with", "intention."],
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
