import type { CaseStudy } from "./types";

/**
 * Copy follows the "rebates 1" page in Notion
 * (2026 portfolio / case studies), transcribed on 19 October 2026.
 *
 * Two places where the source repeats itself have been collapsed rather
 * than reproduced, and both are noted where they occur: the three problems
 * each state themselves twice, and "The approach" and "The first decision"
 * both carry the same three figures. The figures are printed once, where
 * they read as the result of the decision that produced them.
 *
 * The source marks a phrase in several paragraphs with **…**. That is not
 * carried through: the body copy here is set in one weight.
 */
export const rebates: CaseStudy = {
  slug: "rebates",
  client: "Super.com",
  title: "Designing for trust in ambiguity",
  standfirst:
    "A ~70% trial-to-paid conversion rate looked like success — until 4–5% of customers started disputing the recurring charge. I redesigned the journey to bring disputes below 1%, then rebuilt post-signup activation without hiding the membership again.",

  meta: [
    { label: "Role", lines: ["Product Designer"] },
    { label: "Scope", lines: ["Acquisition, onboarding,", "payment, post-signup"] },
    { label: "Timeline", lines: ["October 2025"] },
    { label: "Team", lines: ["1 PM", "2 Engineers", "UXR, Content"] },
    { label: "Tools", lines: ["Figma", "Claude"] },
  ],

  hero: {
    label: "The final membership journey — offer, reward progress, Hub",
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
      /* No heading: in the source this section's heading is the case
         study's title, which the page already prints as its h1. */
      blocks: [
        {
          type: "text",
          body: [
            "I worked on the acquisition team at Super.com, where we partnered with post-checkout networks to introduce people to Super+ through offers like cashback.",
            "These users had just finished a purchase somewhere else, so the challenge was getting them into Super.com in a way that felt clear and trustworthy.",
            "The original flow converted well, but many users were confused about what they had signed up for. Some cancelled quickly or disputed the charge.",
            "Our goal was to bring in higher-quality users by making the membership clearer without adding unnecessary friction.",
          ],
        },
        {
          type: "image",
          label: "Final designs — interactive flow",
          caption: "Final designs — interactive flow",
          ratio: 864 / 483,
        },
      ],
    },

    {
      id: "problem",
      nav: "The Problem",
      eyebrow: "The problem",
      heading: "A high-converting flow was setting the wrong expectations",
      blocks: [
        {
          type: "text",
          body: [
            "About 70% of trial users became paid members, but complaints, chargebacks, and the validation sprints I led showed that many users did not fully understand the experience.",
            "Three problems kept coming up.",
          ],
        },
        {
          /*
            Each problem is stated once. The Notion has every one of these
            twice — a plain-language line with the same point restated
            underneath it — which reads as a rewrite that was pasted in
            beside the original rather than over it.

            The screens carry it rather than a list, because a claim about
            what someone missed is worth nothing without the thing they
            missed next to it; hovering a point spotlights the evidence.
          */
          type: "journey",
          caption: "The original journey — offer, payment, post-signup",
          steps: [
            {
              label: "Offer — $20 cashback after a partner purchase",
              src: "/img/rebates/journey-ad.svg",
              /* The ad is 260x306 — not a phone screen. Cropped to the
                 frame it lost both side margins and most of its copy. */
              fit: "contain",
              /* The one line that names Super+ as the source. It is there,
                 under a logo the buyer has no reason to recognise. */
              focus: { x: 10, y: 42, w: 70, h: 7 },
              title: "The cashback source was unclear.",
              body: "Some users thought the offer came from the partner they had just purchased from, and did not immediately realize they were entering a separate Super.com experience.",
            },
            {
              label: "Payment — card details, with the membership terms below",
              src: "/img/rebates/journey-landing.svg",
              /* The legal block: trial, price and renewal, under the fold. */
              focus: { x: 6, y: 82, w: 88, h: 6 },
              title: "The membership was easy to miss.",
              body: "Some users did not realize they had signed up for a recurring paid membership. The trial, the price and the renewal sat in a legal block under the fold.",
            },
            {
              label: "Post-signup — upload your receipt to claim the $20",
              src: "/img/rebates/journey-receipt.svg",
              /* "Oh, and welcome to Super+!" — the membership arrives as an
                 afterthought on a screen about uploading a receipt. */
              focus: { x: 4, y: 47, w: 88, h: 8 },
              title: "The journey felt disconnected.",
              body: "The ad, landing page, onboarding, and post-signup experience did not always feel like one clear journey.",
            },
          ],
        },
      ],
    },

    {
      id: "approach",
      nav: "Approach",
      eyebrow: "The approach",
      heading: "Make the membership clear before signup",
      blocks: [
        {
          type: "text",
          body: [
            "The solution was not simply adding more information. I had to decide what people needed to understand before signing up, and what could wait until after.",
          ],
        },
        {
          type: "split",
          items: [
            {
              /* "payment", not "signup": the column is about the moment
                 the decision is actually made, and the narrative around it
                 keeps saying "signup" in its own voice. */
              title: "Before payment",
              points: [
                "Who the offer was from",
                "That it was a membership",
                "What it cost",
                "That it renewed",
              ],
            },
            {
              title: "After signup",
              points: [
                "What did I unlock?",
                "What do I do next?",
                "How much progress have I made?",
                "How do I complete the reward?",
              ],
            },
          ],
        },
        /*
          Stacked rather than side by side. Both are flow diagrams drawn
          very wide — 8.3:1 and 5.1:1 — and two of those in one row would
          be a pair of hairlines; given the column's full width each, they
          are still legible.
        */
        {
          type: "image",
          label: "The journey before the split",
          src: "/img/rebates/split-before.svg",
          caption: "Before",
        },
        {
          type: "image",
          label: "The journey after the split",
          src: "/img/rebates/split-after.svg",
          caption: "After",
        },
        {
          type: "lede",
          body: "The goal was not to add more information. It was to make the right information harder to miss.",
        },
      ],
    },

    {
      id: "decision",
      nav: "First Decision",
      eyebrow: "The first decision",
      heading: "Make the membership harder to miss",
      blocks: [
        {
          type: "text",
          body: [
            "The original flow felt very connected to the partner checkout, which made it easy to miss the transition into Super.com.",
            "I made the membership, price, recurring charge, and Super.com branding much more visible before payment.",
          ],
        },
        {
          type: "image",
          label: "Before / after hierarchy",
          caption: "Before / after — hierarchy at the decision point",
          ratio: 864 / 483,
        },
        {
          type: "text",
          body: [
            "That worked. Payment disputes fell, and the trust problem was fixed. But it came with a cost.",
          ],
        },
        {
          /*
            The only place these three figures appear. The Notion prints
            them under "The approach" as well, in the same order and to the
            same point; they belong with the decision that caused them.
          */
          type: "stats",
          items: [
            { value: "4–5% → <1%", label: "Payment disputes" },
            { value: "~70% → ~35%", label: "Trial-to-paid conversion" },
            { value: "~$42 → ~$91", label: "Cost per subscriber" },
          ],
        },
        {
          type: "quote",
          body: "We fixed the trust problem, but made it much more expensive to acquire a member.",
        },
        {
          type: "text",
          body: ["So the question changed."],
        },
        {
          type: "quote",
          body: "How do we keep the clarity that builds trust while removing friction that does not help the decision?",
        },
      ],
    },

    {
      id: "validation",
      nav: "Validation",
      eyebrow: "Learning through validation",
      heading: "Two rapid sprints, run alongside the build",
      blocks: [
        {
          type: "text",
          body: [
            "I ran two rapid validation sprints with UXR while we continued designing and testing the product. The first focused on the landing page and signup flow. The second focused on what happened after someone joined.",
            "The biggest learnings were:",
          ],
        },
        {
          type: "list",
          items: [
            {
              title: "Users needed clearer continuity.",
              body: "I made the Super.com and membership context more obvious earlier.",
            },
            {
              title: "More copy did not always mean more clarity.",
              body: "I focused more on whether users understood the product than on adding explanation.",
            },
            {
              title: "After signup, users needed direction.",
              body: "I moved more guidance into the post-signup experience, where it could actually help someone take the next step.",
            },
          ],
        },
      ],
    },

    {
      id: "solution",
      nav: "Solution",
      eyebrow: "Solution",
      heading: "Clarity before signup, guidance after it",
      blocks: [
        {
          type: "text",
          body: [
            "The original reward felt like one large task. I redesigned it into a four-step journey so members could see their progress and always know what to do next.",
          ],
        },
        {
          type: "steps",
          items: [
            "See cashback",
            "Understand the membership",
            "Sign up",
            "See progress",
            "Open the app",
            "Complete the reward",
            "Return to the Hub",
          ],
        },
        {
          type: "image",
          label: "Four-step welcome reward + app handoff",
          caption: "Four-step welcome reward and app handoff",
          ratio: 864 / 483,
        },
        {
          type: "text",
          body: [
            "Before signup, the experience helps someone make an informed decision. After signup, it helps them understand what to do next.",
          ],
        },
        {
          type: "stats",
          items: [{ value: "33% → 52%", label: "Post-signup app opens" }],
        },

        /*
          What the product became is part of the solution, not a chapter
          after it. The old section's heading carries over as a lede, so
          the turn in the story still reads as a turn without the rail
          gaining an entry for what is really the same answer, told on.
        */
        {
          type: "lede",
          body: "As the product grew, the same model became a shared Hub.",
        },
        {
          type: "text",
          body: [
            "As Rebates added more ways to earn, the same progress + next action model became a shared Hub. Members could see what they had completed, what was available, and what to do next.",
            "What started as an onboarding pattern became a reusable part of the product.",
          ],
        },
        {
          type: "image",
          label: "Rebates Hub mockup",
          caption: "Rebates Hub — progress and next action, made persistent",
          ratio: 864 / 483,
        },
        {
          type: "images",
          items: [
            { label: "Hub — earn states", ratio: 3 / 4 },
            { label: "Hub — reward detail", ratio: 3 / 4 },
            { label: "Hub — completed", ratio: 3 / 4 },
          ],
          caption: "Supporting states",
        },
      ],
    },

    {
      id: "learnings",
      nav: "Learnings",
      eyebrow: "What I learned",
      heading: "Clarity is about prioritization",
      blocks: [
        {
          type: "text",
          body: [
            "I started this project thinking that if users were confused, we needed to explain more. I left thinking differently.",
          ],
        },
        {
          type: "quote",
          body: "Clarity is not about showing everything. It is about showing the right thing at the right moment.",
        },
        {
          type: "text",
          body: [
            "The biggest lesson was learning how to balance trust, conversion, and business performance without treating any one metric in isolation.",
          ],
        },
      ],
    },
  ],
};
