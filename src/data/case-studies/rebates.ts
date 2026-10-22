import type { CaseStudy } from "./types";

/**
 * Rebuilt from the "rebates" frame in Figma (2026 portfolio, node
 * 445:1837), read on 20 October 2026. Order, copy and section labels
 * follow that frame rather than the earlier Notion draft.
 *
 * Three things in the frame are not reproduced, each for a reason:
 *
 *  - "Magic Extractor is macOs" sits under the overview heading. It is
 *    template text left behind from whatever the frame was duplicated
 *    from, and names a product this case study has nothing to do with.
 *  - "The redesign resulted in one connected member journey…" is set
 *    twice, at the top of the approach and again just before the
 *    research block. It is printed once, where it introduces the journey
 *    diagram it is about.
 *  - The rail in the frame lists a "Visuals" entry. No such section
 *    exists on the canvas, so the rail here lists what the page has.
 *
 * Several blocks in the frame are flattened screenshots of text — the
 * stats panels, the three problems, the two columns, the research cards.
 * Those are set as real type here, which is why they can reflow.
 */
export const rebates: CaseStudy = {
  slug: "rebates",
  client: "Super.com",
  title: "Designing trust into a high-converting membership flow",
  /* No standfirst: the frame opens on the title and goes straight into
     the overview. */

  meta: [
    { label: "Role", lines: ["design/product"] },
    { label: "Timeline", lines: ["October 2025"] },
    /* The frame reads "1 PM 2 Engereers" and "figma claude" — the typo
       and the lowercase are not carried over. */
    { label: "Team", lines: ["1 PM", "2 Engineers"] },
    { label: "Tools", lines: ["Figma", "Claude"] },
  ],

  hero: {
    label: "The membership journey — offer, reward, handoff, Hub, complete",
    video: {
      src: "/video/rebates-cover.mp4",
      webm: "/video/rebates-cover.webm",
      still: "/img/rebates/cover-still.jpg",
    },
  },

  sections: [
    {
      id: "overview",
      nav: "Overview",
      eyebrow: "Overview",
      heading: "0→1 growth product, built quickly in ambiguity",
      blocks: [
        {
          /* In the frame the acquisition screen stands beside the figures
             rather than under them: the number and the thing it is about
             are read together. */
          type: "pair",
          media: {
            label: "Acquisition — the redesigned offer and payment screen",
            ratio: 346 / 544,
          },
          blocks: [
            {
              type: "lede",
              body: "The redesign improved trust — and exposed the real tension.",
            },
            {
              type: "stats",
              items: [
                { value: "~4–5% → under 1%", label: "Payment disputes" },
                { value: "~70% → ~35%", label: "Trial-to-paid after transparency" },
                { value: "33% → 52%", label: "Post-signup app opens" },
              ],
            },
          ],
        },
        {
          type: "text",
          body: [
            "The numbers are intentionally not all wins. They tell the core tension of the project: we improved trust and transaction quality, but at a real cost to conversion. The rest of the work was about rebuilding performance without undoing the transparency gains.",
          ],
        },
      ],
    },

    {
      id: "problem",
      nav: "The problem",
      eyebrow: "The problem",
      heading: "A high-converting funnel was creating the wrong expectations",
      blocks: [
        {
          type: "text",
          body: [
            "A customer could finish a purchase in another app, see an offer for cashback, and enter a short trial that became a paid monthly membership. The original flow converted extremely well: roughly 70% of trial users became paid members. But downstream behavior showed that the journey was not creating enough informed intent. Customer complaints and chargebacks surfaced three connected problems:",
          ],
        },
        {
          /*
            The frame sets the three screens in one row and the three
            problems in another, so a claim and its evidence are a column
            apart. Here they are one step each, and hovering a step
            spotlights the part of the screen the problem is about.
          */
          type: "journey",
          steps: [
            {
              label: "Offer — $20 cashback after a partner purchase",
              src: "/img/rebates/journey-ad.svg",
              /* The ad is 260x306 — not a phone screen. Cropped to the
                 frame it lost both side margins and most of its copy. */
              fit: "contain",
              /* The one line that names Super+ as the source. */
              focus: { x: 10, y: 42, w: 70, h: 7 },
              title:
                "Some users thought the cashback came from the partner they had just purchased from.",
              body: "They did not immediately realize they were entering a separate Super.com experience.",
            },
            {
              label: "Payment — card details, with the membership terms below",
              src: "/img/rebates/journey-landing.svg",
              /* The legal block: trial, price and renewal, under the fold. */
              focus: { x: 6, y: 82, w: 88, h: 6 },
              title:
                "Some customers did not realize they had signed up for a recurring membership at all.",
              body: "This showed up directly in customer complaints.",
            },
            {
              label: "Post-signup — upload your receipt to claim the $20",
              src: "/img/rebates/journey-receipt.svg",
              /* "Oh, and welcome to Super+!" — the membership arrives as an
                 afterthought on a screen about uploading a receipt. */
              focus: { x: 4, y: 47, w: 88, h: 8 },
              title:
                "The ad, landing experience, and post-signup journey did not tell one coherent story.",
              body: "Users could enter through one promise, encounter a different company and membership relationship, then land in a post-signup experience that did not always make the next action obvious.",
            },
          ],
        },
      ],
    },

    {
      id: "approach",
      nav: "Approach",
      eyebrow: "The core tension",
      heading: "Clarity without cognitive overload",
      blocks: [
        {
          type: "text",
          body: [
            "The problem was not simply adding more transparency. It was deciding what someone needed to understand before signing up, and what could wait until after.",
          ],
        },
        {
          /* Set as sentences in the frame; the same four things, kept as
             a list so the two moments stay comparable at a glance. */
          type: "split",
          items: [
            {
              title: "Before payment",
              points: [
                "Who the offer was from",
                "That this was a membership",
                "What it cost",
                "That the charge recurred",
              ],
            },
            {
              title: "After signup",
              points: [
                "What did I just unlock?",
                "What do I do next?",
                "How far along am I?",
                "How do I complete the reward?",
              ],
            },
          ],
        },
        {
          type: "text",
          body: [
            "The redesign resulted in one connected member journey. The experience gives members a different kind of clarity at each stage: enough context to make an informed decision before signup, then enough guidance to understand what to do next after it.",
          ],
        },
        {
          type: "image",
          label: "End-to-end journey — clarity before signup, guidance after it",
          ratio: 763 / 427,
        },
        {
          type: "lede",
          body: "Make the recurring commitment impossible to miss.",
        },
        {
          type: "text",
          body: [
            "The original experience benefited from feeling native to the partner checkout, but that same continuity made the transition into Super.com easier to overlook. My first judgment was to prioritize informed customer intent over maximum conversion. I made the information that materially changed the decision — who the offer was from, what the membership was, what it cost, and that it recurred — visually harder to miss before payment. The goal was not maximum disclosure. It was clearer prioritization at the decision point.",
          ],
        },
        {
          type: "image",
          label: "Before / after — the hierarchy at the decision point",
          ratio: 763 / 427,
        },
        {
          type: "stats",
          items: [
            { value: "~4–5% → under 1%", label: "Payment disputes" },
            { value: "~70% → ~35%", label: "Trial-to-paid" },
            { value: "~$42 → ~$91", label: "Cost per subscriber" },
          ],
        },
      ],
    },

    {
      id: "learnings",
      nav: "Learnings",
      /* No eyebrow in the frame: the heading carries straight on from the
         figures above it. */
      heading: "The research told me what had to stay — and what could move later.",
      blocks: [
        {
          type: "text",
          body: [
            "I used two rapid validation sprints alongside live product experiments: one focused on acquisition and onboarding, and one focused on the post-signup journey. Because this was a fast-moving 0→1 build, I did not treat research as a separate phase. I sat in on moderated sessions with recruited participants entering through a realistic post-purchase flow and iterated between sessions. The loop became: observe → make a judgment → change the design → validate again.",
          ],
        },
        {
          type: "findings",
          items: [
            {
              finding: "Users needed clearer continuity across the journey",
              body: "The confusion between the partner experience and Super.com reinforced that the source of the reward and the membership relationship needed to become clear earlier.",
              decision:
                "I strengthened Super.com and membership context at the decision point.",
            },
            {
              finding: "More copy did not automatically create more clarity",
              body: "A location-rewards direction, “Earn on the go,” sounded concise internally but tested poorly with users.",
              decision:
                "I stopped treating shorter or more persuasive copy as inherently clearer and prioritized whether users formed the intended mental model.",
            },
            {
              finding: "After signup, users needed direction more than persuasion",
              body: "The guided, forced-task journey tested well qualitatively. Participants could understand their progress and identify what to do next.",
              decision:
                "Rather than keep adding education to the acquisition screen, I moved the next layer of guidance to the post-signup experience, where it became actionable.",
            },
          ],
        },
      ],
    },

    {
      id: "solution",
      nav: "Solution",
      eyebrow: "End-to-end example",
      heading: "From signup to a clear next action",
      blocks: [
        {
          type: "text",
          body: [
            "Once someone had made an informed decision to join, the problem changed from explaining the membership to helping them experience its value. I restructured the reward from one large claim into a four-step journey with visible progress and explicit next actions.",
          ],
        },
        {
          type: "image",
          label: "Four-step welcome reward and app handoff",
          ratio: 763 / 427,
        },
      ],
    },
  ],
};
