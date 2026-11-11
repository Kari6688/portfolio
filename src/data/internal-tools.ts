/**
 * The internal tools, behind the password.
 *
 * Both are Super.com work with no public page, which is why they live
 * here rather than in `case-studies/`. The page is laid out from Figma
 * node 705:73048: each tool is a row — its name and a line beside a
 * thumbnail — that opens into the write-up below.
 *
 * Written as blocks rather than as paragraphs with a media list beside
 * them: the visuals land in the middle of the argument, not at the end
 * of it, and a separate array would have to carry its own ordering to
 * say so.
 */
export type InternalBlock =
  | { type: "text"; body: string[] }
  | { type: "list"; lead?: string; items: string[] }
  /** The questions the tool is asked, set as the questions they are. */
  | { type: "asks"; lead?: string; items: string[] }
  /** A lead-in in ink, then the rest of the line in the body grey. */
  | { type: "notes"; items: { title: string; body: string }[] }
  | {
      type: "video";
      src: string;
      ratio?: string;
      webm?: string;
      still: string;
      alt: string;
      ground?: string;
      caption?: string;
    }
  | {
      type: "image";
      src: string;
      alt: string;
      ground?: string;
      caption?: string;
      /** Set for a screenshot that is a fragment of an interface rather
       *  than a view of one, so it is printed small. */
      inset?: boolean;
    };

export type InternalSection = { heading: string; blocks: InternalBlock[] };

/** The clip that stands beside a tool's name, before it is opened. */
export type InternalThumb = {
  src: string;
  webm?: string;
  still: string;
  alt: string;
  /** The clip's own ratio, so the frame is the shape of what is in it. */
  ratio: string;
};

export type InternalTool = {
  slug: string;
  name: string;
  /** The line beside the thumbnail — from the layout, not the write-up. */
  summary: string;
  thumb: InternalThumb;
  sections: InternalSection[];
};

/** What the page says before the first tool. */
export const internalIntro = {
  standfirst:
    "I used AI to build tools for my teams, making it easier to find past tests, share prototypes, and get inspiration from what other designers were building.",
  tools: ["Claude", "Claude Code", "Vercel", "Figma", "Notion"],
  /*
    The same five again, as their own marks. Each one is set on a shared
    56px canvas so the row needs a single height rather than a number per
    logo, and the widths below are that canvas's — the aspect the browser
    reserves before the file lands.
  */
  toolMarks: [
    { name: "Claude", src: "/img/internal/logos/claude.png", w: 186 },
    { name: "Claude Code", src: "/img/internal/logos/claude-code.png", w: 299 },
    { name: "Vercel", src: "/img/internal/logos/vercel.png", w: 190 },
    { name: "Figma", src: "/img/internal/logos/figma.png", w: 143 },
    { name: "Notion", src: "/img/internal/logos/notion.png", w: 153 },
  ],
};

/** And what it says after the last one. */
export const internalLearnings = {
  heading: "What I learned",
  items: [
    {
      title: "AI is most useful when it solves a real problem.",
      body: "The best tools came from recurring friction I was already seeing on the team.",
    },
    {
      title: "Build around existing habits.",
      body: "The experiment lookup became easier to use when it worked through Claude and Slack, where people were already working.",
    },
    {
      title: "Internal tools still need product thinking.",
      body: "They need a clear problem, reliable information, and a reason for people to use them.",
    },
  ],
};

export const internalTools: InternalTool[] = [
  {
    slug: "experiment-tracker",
    name: "Experiment Tracker",
    summary: "A searchable library of every Rebates experiment.",
    thumb: {
      src: "/video/internal-tracker.mp4",
      webm: "/video/internal-tracker.webm",
      still: "/img/internal/tracker-still.jpg",
      alt: "The experiment library: the full list, a search for “payment page”, and an experiment opened to its result and what we learned",
      ratio: "1512 / 816",
    },
    sections: [
      {
        heading: "The problem",
        blocks: [
          {
            type: "text",
            body: [
              "Rebates had more than 50 experiments spread across Notion, Figma, and Slack.",
            ],
          },
          {
            type: "list",
            lead: "It was hard to quickly answer basic questions like:",
            items: [
              "What have we tested already?",
              "What won?",
              "Did we test this copy before?",
              "Where is the final design?",
            ],
          },
          {
            type: "text",
            body: [
              "A PM on my team had already created a Notion tracker, but it was still difficult to search and understand everything at a glance.",
            ],
          },
        ],
      },
      {
        heading: "What I built",
        blocks: [
          {
            type: "text",
            body: [
              "I used Claude and Claude Code to turn the existing Notion tracker into a searchable visual experiment library.",
              "The library lets the team quickly find a past test, understand the result and key learning, and jump to the related Figma file.",
              "I also built a Claude skill on top of the same data, so teammates could ask questions in plain language:",
            ],
          },
          {
            type: "asks",
            items: [
              "What have we tested for onboarding?",
              "Have we tested this copy before?",
            ],
          },
          {
            type: "image",
            src: "/img/internal/skill-prompt.webp",
            alt: "The Claude prompt box with the /rebates-test-lookup command typed into it",
            inset: true,
          },
          {
            type: "image",
            src: "/img/internal/skill-answer.webp",
            alt: "Claude answering which payment screen copy won, with the winners, the tests where control was kept, and links to Figma, Amplitude, the PRD and the tracker",
            caption:
              "The skill answers out of the tracker, and links back to the file, the dashboard and the PRD.",
          },
          {
            type: "text",
            body: [
              "I then connected it to Slack so the team could access the same information where they were already working.",
            ],
          },
          {
            type: "image",
            src: "/img/internal/slack.webp",
            alt: "The same lookup answering in Slack, with the experiment, its results, the code it touched and a note that the tracker entry is out of date",
            ground: "#1a1d21",
            caption: "The same answer in Slack, where the question usually gets asked.",
          },
        ],
      },
      {
        heading: "Early impact",
        blocks: [
          {
            type: "text",
            body: [
              "When I shared the tool, teammates started using it right away to look up past experiments during their day-to-day work.",
              "The goal was simple: make existing knowledge easier to find so we could spend less time searching and avoid repeating work.",
            ],
          },
        ],
      },
    ],
  },

  {
    slug: "playground",
    name: "Playground for Designers",
    summary:
      "A shared playground where the design team publishes prototypes and sees what everyone else is building.",
    thumb: {
      src: "/video/internal-playground.mp4",
      webm: "/video/internal-playground.webm",
      still: "/img/internal/playground-still.jpg",
      alt: "The playground: a grid of prototype cards by designer, and one of them opened to a phone flow",
      ratio: "1512 / 816",
    },
    sections: [
      {
        heading: "The problem",
        blocks: [
          {
            type: "text",
            body: [
              "There was no shared place for designers to see the prototypes other teams were building.",
              "Most prototypes only surfaced during design crit, and after the meeting the links were often scattered across Figma, Slack, or individual projects.",
              "As more designers started experimenting with AI and coded prototypes, I saw an opportunity to make that work more visible.",
            ],
          },
        ],
      },
      {
        heading: "What I built",
        blocks: [
          {
            type: "text",
            body: [
              "Using AI and code, I built a shared prototype playground where designers could publish their work and browse what other teams were exploring.",
              "It became a place for everything from production MVPs to small experimental ideas.",
              "I also started using coded prototypes for more complex experiments so teammates could experience full flows, switch between variants, and review the interaction rather than only looking at static screens.",
            ],
          },
        ],
      },
      {
        heading: "Early impact",
        blocks: [
          {
            type: "text",
            body: [
              "More prototypes started showing up in design crit and stakeholder reviews, and designers had an easier way to see what other teams were working on.",
              "It also became a shared resource that other designers could contribute to rather than a tool owned by one person.",
            ],
          },
        ],
      },
    ],
  },
];
