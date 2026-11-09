/**
 * The two internal tools, behind the password.
 *
 * Both are Super.com work with no public page, which is why they live
 * here rather than in `case-studies/`. The shape is smaller than a case
 * study on purpose — a line you can read at a glance, then the sections
 * that open — because what these need is a walk through two tools, not
 * two case studies.
 *
 * Written as blocks rather than as paragraphs with an image list beside
 * them: the visuals land in the middle of the argument in both of these,
 * not at the end of it, and a separate media array would have to carry
 * its own ordering to say so.
 */
export type InternalBlock =
  | { type: "text"; body: string[] }
  | { type: "list"; lead?: string; items: string[] }
  /** The questions the tool is asked, set as the questions they are. */
  | { type: "asks"; lead?: string; items: string[] }
  | {
      type: "video";
      src: string;
      /** The clip's own aspect ratio, as a CSS ratio — the frame takes
       *  its shape from this so nothing is cropped to fit a guess. */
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
      /** Set for a screenshot that is wider than it is tall by a lot, or
       *  small enough that filling the column would blow it up. */
      inset?: boolean;
    };

export type InternalSection = { heading: string; blocks: InternalBlock[] };

export type InternalTool = {
  slug: string;
  name: string;
  /** What it is, in a line — printed under the name, always visible. */
  summary: string;
  /** What it was made with. */
  tools: string[];
  sections: InternalSection[];
};

const TOOLS = ["Claude", "Claude Code", "Vercel", "Figma", "Notion"];

export const internalTools: InternalTool[] = [
  {
    slug: "experiment-tracker",
    name: "Rebates Experiment Tracker",
    summary:
      "A searchable library of every Rebates experiment — what was tested, what won, and where the file is.",
    tools: TOOLS,
    sections: [
      {
        heading: "The problem",
        blocks: [
          {
            type: "list",
            lead: "Rebates had more than 50 experiments spread across Notion, Figma, and Slack, which made it hard to quickly answer simple questions like:",
            items: [
              "What have we already tested?",
              "Did we test this copy before?",
              "What won?",
              "Where is the final design?",
            ],
          },
          {
            type: "text",
            body: [
              "A PM on my team had already created a Notion tracker, but there was no easy way to see all the information at a glance or search it quickly during day-to-day work.",
            ],
          },
        ],
      },
      {
        heading: "The solution",
        blocks: [
          {
            type: "text",
            body: [
              "I used the existing Notion tracker as the source of truth and built a searchable visual experiment library with Claude and Claude Code.",
              "The library makes it easier to find a past experiment, see the result and key learning, and jump directly to the related Figma file.",
            ],
          },
          {
            type: "video",
            src: "/video/internal-tracker.mp4",
            ratio: "1512 / 827",
            webm: "/video/internal-tracker.webm",
            still: "/img/internal/tracker-still.jpg",
            alt: "The experiment library: the full list, a search for “payment page”, and an experiment opened to its result and what we learned",
            ground: "#f4f4f5",
            caption: "The library, and a search for what has already been tried on the payment page.",
          },
          {
            type: "text",
            body: [
              "I also turned the same data into a Claude skill, so teammates could ask questions in plain language instead of manually searching the tracker.",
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
            ground: "#f4f4f5",
            inset: true,
          },
          {
            type: "image",
            src: "/img/internal/skill-answer.webp",
            alt: "Claude answering which payment screen copy won, with the winners, the tests where control was kept, and links to Figma, Amplitude, the PRD and the tracker",
            ground: "#f4f4f5",
            caption: "The skill answers out of the tracker, and links back to the file, the dashboard and the PRD.",
          },
          {
            type: "text",
            body: [
              "To make it even easier to use, I also connected the workflow to Slack, so the team could access the information where they were already working instead of having to remember another tool.",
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
        heading: "Team feedback",
        blocks: [
          {
            type: "text",
            body: [
              "When I shared the tool with the team, people started using it right away to look up past experiments and answers during their day-to-day work.",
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
      "A shared hub where the design team publishes prototypes and sees what everyone else is building.",
    tools: TOOLS,
    sections: [
      {
        heading: "The problem",
        blocks: [
          {
            type: "text",
            body: [
              "I built a shared playground for the design team to make it easier to share prototypes and see what other teams were exploring.",
              "Before this, the main way we saw each other’s work was during design crit, when someone happened to share a prototype link. As more designers started experimenting with AI and coded prototypes, I saw an opportunity to create one shared space for everything from MVPs to fun, experimental ideas.",
            ],
          },
          {
            type: "video",
            src: "/video/internal-playground.mp4",
            ratio: "1440 / 788",
            webm: "/video/internal-playground.webm",
            still: "/img/internal/playground-still.jpg",
            alt: "The playground: a grid of prototype cards by designer, and one of them opened to a phone flow",
            ground: "#f4f4f5",
            caption: "The hub, and a prototype opened from it.",
          },
        ],
      },
      {
        heading: "The solution",
        blocks: [
          {
            type: "text",
            body: [
              "I created a shared prototype hub where designers could publish their work, browse what others were building, and use the space as a source of inspiration.",
              "The goal was to make prototyping feel more visible and collaborative instead of keeping experiments scattered across individual links and files.",
            ],
          },
        ],
      },
      {
        heading: "Impact",
        blocks: [
          {
            type: "list",
            items: [
              "More prototypes started showing up in design crit and stakeholder reviews.",
              "Designers had an easier way to see what other teams were working on.",
              "The playground became a shared resource that everyone could contribute to, not just something owned by one person.",
            ],
          },
        ],
      },
      {
        heading: "Team feedback",
        blocks: [
          {
            type: "text",
            body: [
              "When I first shared the playground, designers immediately gave feedback on what they wanted to see next and how the experience could improve.",
              "That feedback helped shape the next version and made it feel more like a tool the team was building together.",
            ],
          },
        ],
      },
    ],
  },
];
