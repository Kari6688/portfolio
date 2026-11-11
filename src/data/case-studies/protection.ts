import type { CaseStudy } from "./types";

/** Transcribed from the "protection 1" Notion page. */
export const protection: CaseStudy = {
  slug: "protection",
  client: "Super.com",
  title: "From one feature to a scalable protection suite",
  /* The standfirst used to carry this under the title. It says more as
     a paragraph with the client named above it, which is how the other
     studies open. */
  /* The client and what they do, and nothing past that. The overview
     under it opens on what Shipment Protection is, so an intro that
     also explained the benefit said the same thing twice running. */
  intro: {
    heading: "Super.com, all in one savings app",
    body: [
      "Super.com is a membership app that helps people save on everyday spending. Protection is one of the things that membership buys, and the product I worked on inside it.",
    ],
  },

  meta: [
    { label: "Role", lines: ["Product Designer"] },
    { label: "Timeline", lines: ["2025–2026"] },
    { label: "Team", lines: ["1 PM", "4 Engineers", "1 Data scientist"] },
    { label: "Scope", lines: ["0→1 product", "Protection Hub"] },
    /* One per line, as every other chip in these studies is. Set as the
       single sentence the Notion page keeps it in, the chip wrapped mid
       phrase and read as a paragraph that had been squeezed into a box. */
    {
      label: "Skills",
      lines: [
        "Product design",
        "Research & usability testing",
        "Experimentation",
        "Information architecture",
      ],
    },
  ],

  /* The three the piece is carried by. Each is argued for in its own
     section further down, a screen or more apart from here, so none of
     them reads as a repeat. */
  outcome: [
    { value: "+27.8%", label: "Trial signup, relative to control" },
    { value: "21K", label: "New members as it launched (Oct 2025)" },
    { value: "~70%", label: "M1 retention" },
  ],

  hero: {
    label: "Shipment Protection — what is covered, and how a claim is filed",
    ground: "#f2f2f2",
    image: "/img/protection/cover-still.jpg",
  },

  sections: [
    {
      id: "overview",
      nav: "Overview",
      eyebrow: "Overview",
      heading: "What is Shipment protection?",
      blocks: [
        {
          type: "text",
          body: [
            "Online shopping has a familiar worry: what if the package never shows up, gets stolen, or arrives broken? Shipment Protection is a Super.com membership benefit that pays members back when that happens.",
            "I designed it from the very first version. Over the next year it grew from one product sold through partner ads into a family of protection benefits, brought together in one place: the Protection Hub.",
          ],
        },
        {
          type: "coverage",
          label: "What's covered",
          items: [
            {
              icon: "parcel",
              title: "Stolen",
              body: "For packages taken after delivery.",
            },
            {
              icon: "home",
              title: "Lost",
              body: "For packages that never arrive.",
            },
            {
              icon: "truck",
              title: "Damaged",
              body: "For items that arrive broken or damaged.",
            },
          ],
        },
      ],
    },

    {
      id: "challenge",
      nav: "The challenge",
      eyebrow: "The challenge",
      heading: "How do you make a new benefit feel valuable?",
      blocks: [
        {
          type: "text",
          body: [
            "Shipment Protection was a new product, so we did not yet know how people would understand it or what would make the benefit feel worth paying for.",
            "I tested different ways of positioning it, from functional reimbursement language to a more emotional “worry-free protection” direction. The reassuring version performed best.",
          ],
        },
        {
          type: "postits",
          lead: "Through customer feedback and research, three problems kept coming up:",
          items: [
            "\u201CWhen it says 100% reimbursement\u2026 it\u2019s only $500\u2026 If I signed up and then read that later, I would probably cancel my membership.\u201D",
            "\u201CI don\u2019t wanna risk being a member and paying $15 a month and then not being able to use the service.\u201D",
          ],
        },
        {
          type: "stats",
          items: [
            { value: "4.59% → 5.87%", label: "Trial signup" },
            { value: "+27.8%", label: "Relative lift vs. control" },
          ],
        },
        {
          type: "quote",
          body: "People responded more to the feeling of being protected than to the mechanics of reimbursement.",
        },
        {
          type: "text",
          body: [
            "That shaped how we positioned the product going forward: lead with the value, then explain how it works. The mechanics still had to be there — the usability testing was clear that finding them late felt like a bait and switch.",
          ],
        },
      ],
    },

    {
      id: "approach",
      nav: "Approach",
      eyebrow: "The approach",
      heading: "Three ways to say the same thing",
      blocks: [
        {
          type: "text",
          body: [
            "The three versions below offer an identical benefit and differ only in what they lead with — a limited-time free trial, the package in front of you, or the feeling of not having to worry. Each pairs its headline with the same three-row proof block, so the comparison is the promise and nothing else.",
          ],
        },
        {
          type: "gallery",
          framed: true,
          flow: true,
          label: "Positioning",
          caption:
            "Same benefit, three promises. The worry-free version won, and the mechanics moved below it rather than out of it.",
          items: [
            {
              label:
                "Onboarding screen headed \u201CProtect your packages for free for a limited time!\u201D",
              src: "/img/protection/position-limited.svg",
              title: "Limited time",
            },
            {
              label:
                "Onboarding screen headed \u201CFree shipment protection for this package\u201D",
              src: "/img/protection/position-package.svg",
              title: "This package",
            },
            {
              label: "Onboarding screen headed \u201CUnlock your worry-free protection!\u201D",
              src: "/img/protection/position-worryfree.svg",
              title: "Worry-free \u2014 winner",
            },
          ],
        },
        {
          type: "text",
          body: [
            "A second test asked whether to sell the benefit on its own or as part of the wider membership. We compared a page about Shipment Protection alone against pages that bundled it with everything else Super+ includes. The focused page won, so the message stayed simple and specific.",
          ],
        },
        {
          type: "quote",
          body: "Users like to know that Shipment Protection was there when they need it.",
        },
      ],
    },

    {
      id: "solution",
      nav: "Solution",
      eyebrow: "The solution",
      heading: "Turning policy into a guided claims experience",
      blocks: [
        {
          type: "text",
          body: [
            "Getting members to sign up was only the first part of the experience. The product also had to work when something actually went wrong.",
            "The original claims process relied on a third-party form that was difficult for both members and our operations team to work through. I designed the full in-app claims experience, translating policy rules into a flow that adapted to the member's situation.",
          ],
        },
        {
          type: "stats",
          items: [
            { value: "21K", label: "New members as it launched (Oct 2025)" },
            { value: "~70%", label: "M1 retention" },
          ],
        },
        {
          type: "beforeAfter",
          label: "From the page to the claim",
          before: {
            name: "Info page",
            media: { label: "The Shipment Protection info page in the app" },
            clip: {
              src: "/video/sp-info.mp4",
              webm: "/video/sp-info.webm",
              still: "/img/protection/sp-info-still.jpg",
            },
          },
          after: {
            name: "Claim flow",
            media: { label: "The in-app claim flow, from the first step to the confirmation" },
            clip: {
              src: "/video/sp-claim.mp4",
              webm: "/video/sp-claim.webm",
              still: "/img/protection/sp-claim-still.jpg",
            },
          },
          caption:
            "Left, where a member arrives once something has gone wrong: eligibility, the steps, the FAQs, and the way in. Right, what that way in opens — ten steps that ask only what this claim needs, and a confirmation that says what happens next.",
        },
        {
          type: "list",
          items: [
            {
              title: "Wider reach",
              body: "First offered only to shoppers coming from partner ads, it was later opened to all members.",
            },
            {
              title: "A better claims experience",
              body: "When a package goes missing, members file a claim in a guided in-app flow. It replaced a clunky third-party form and cut the claims the support team had to review by about half.",
            },
            {
              title: "A second product",
              body: "The success of Shipment Protection made room for more protection benefits.",
            },
          ],
        },
      ],
    },

    {
      id: "evolution",
      nav: "Evolution",
      eyebrow: "The evolution",
      heading: "From one product to a protection suite",
      blocks: [
        {
          type: "text",
          body: [
            "I designed Price Drop Protection, which pays members back if an item's price drops after they buy it. Together with Shipment Protection it became part of a bigger Purchase Protection plan — and that is where the problem changed.",
            "Each product had its own home-screen tile, entry point and rules, and members on different plans had different benefits. Every new product would make the app more cluttered and harder to understand.",
          ],
        },
        {
          type: "compare",
          label: "Member journey",
          sides: [
            {
              name: "Before",
              title: "One product, one path",
              body: "Every route — the partner ad, the home-screen tile, the signup — converged on a single info page and a single claim form. Adding a second benefit meant adding a second one of everything.",
              media: {
                label:
                  "Flow diagram: partner ad and home tile lead to the Shipment Protection landing page, through signup to the info page, and out to a claim",
                src: "/img/protection/flow-before.svg",
                fit: "contain",
              },
            },
            {
              name: "After",
              title: "A hub that adapts to the plan",
              body: "The same entry points now land on the Protection Hub, which branches to whichever benefits the member's plan includes. Each keeps its own info page and claim form behind one shared door.",
              points: [
                "One tile instead of many: a single “Purchase protection” tile replaced the separate tiles on the home screen and the membership tab.",
                "One hub that adapts to your plan: everyone sees Shipment Protection, and Price Drop Protection only appears for members whose plan includes it. The hub looks complete whether it shows one benefit or several.",
                "Built to grow: new protection products slot into the hub instead of needing their own entry point.",
              ],
              media: {
                label:
                  "Flow diagram: the same entry points lead to the Protection Hub, which branches to Shipment Protection and Price Drop Protection, each with its own claim form",
                src: "/img/protection/flow-after.svg",
                fit: "contain",
              },
            },
          ],
        },
        {
          type: "gallery",
          framed: true,
          label: "One tile, one hub",
          caption:
            "The single tile replaces the separate ones, and the hub behind it shows a member only what their plan includes. It has to look finished either way \u2014 which is the whole test of a container built to be added to.",
          items: [
            {
              label:
                "Home-screen tile reading \u201CProtect orders \u2014 covers up to $1,000\u201D",
              src: "/img/protection/hub-tile.svg",
              title: "The entry point",
              bare: true,
            },
            {
              label:
                "Protection Hub showing Shipment protection and Price drop protection, for a member on the full Purchase Protection plan",
              src: "/img/protection/hub-both.svg",
              title: "The full plan",
            },
            {
              label:
                "Protection Hub showing Shipment protection only, for a member whose plan includes the one benefit",
              src: "/img/protection/hub-shipment-only.svg",
              title: "Shipment Protection only",
            },
          ],
        },
        {
          type: "lede",
          body: "The goal was not a jump in signups. It was to simplify without breaking anything.",
        },
        {
          type: "text",
          body: [
            "So we ran a “do no harm” test with roughly 235,000 members per group between February and March 2026. The hub held, and rolled out to 100% of US members — the foundation the protection products that came after it are built on.",
          ],
        },
      ],
    },

    {
      id: "learnings",
      nav: "Learnings",
      eyebrow: "Learnings",
      heading: "What I learned",
      blocks: [
        {
          type: "notes",
          items: [
            {
              title: "Launch, then let testing shape the product",
              body: "Getting the first version into market gave us real signals about how people understood and valued protection — signals no amount of arguing about the copy beforehand would have produced.",
            },
            {
              title: "People buy the feeling of protection, not the feature",
              body: "Members may rarely need to use the product, so the two moments that matter most are understanding the value upfront and getting help when something goes wrong.",
            },
            {
              title: "Designing for scale is an ongoing process",
              body: "As new protection products continue to launch, I am still iterating on how they should fit into one clear system without adding complexity to it.",
            },
          ],
        },
      ],
    },
  ],
};
