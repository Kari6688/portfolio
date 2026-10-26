import type { CaseStudy } from "./types";

/**
 * Content from the "rebates 1" page in Notion, read on 25 October 2026.
 * Layout and section order follow the "rebates — site layout" frame in
 * Figma (2026 portfolio, node 518:13337), read the same day.
 *
 * Where the two disagree, Notion wins on words and Figma on shape. The
 * Notion draft carries a handful of typing slips — "itereating",
 * "decrese", "trancparency", "itterate" — which are set correctly here;
 * nothing else in the wording is changed. "Sing up" is left as it is in
 * the journey diagram, because the diagram is an exported image.
 *
 * Four of the page's slots are still waiting on artwork: the interactive
 * flow at the top, the landing page before and after, the post-onboarding
 * before and after, and the Rebates 1.5 and Hub screens. Each is a
 * labelled placeholder — the label is what the box prints now and what
 * the picture will be described as later.
 */
export const rebates: CaseStudy = {
  slug: "rebates",
  client: "Super.com",
  title: "Designing for trust in ambiguity",

  /* Between the title and the first chapter, as the layout has it. The
     client's name is said here in a sentence, so it is not also stacked
     bare above the title. */
  intro: {
    heading: "Super.com, all in one savings app",
    body: [
      "I worked on the acquisition team at Super.com, a membership app that helps people save on everyday spending. Rebates was one of the ways we introduced new users to Super+ through cashback offers shown after checkout with one of our partners.",
    ],
  },

  meta: [
    { label: "Role", lines: ["Product Designer"] },
    { label: "Timeline", lines: ["5 months", "Dec 2025 – Apr 2026"] },
    { label: "Team", lines: ["1 PM", "3 Engineers", "1 Content designer"] },
    { label: "Skills", lines: ["Product Design", "User Research", "Prototyping"] },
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
      heading: "What is Rebates?",
      blocks: [
        {
          type: "text",
          body: [
            "The users entered the Rebates flow right after making a purchase somewhere else, many had little context about Super.com. The original flow converted well, but some users did not fully understand that they were signing up for a recurring membership. This led to quick cancellations and disputed charges.",
            "Our main goal was to reduce cancellations while still growing acquisition and conversion numbers. The challenge was making the membership clearer and more trustworthy without making the offer less appealing or adding too much friction.",
          ],
        },
        {
          type: "image",
          label: "Final designs — the interactive flow end to end",
          ratio: 763 / 427,
        },
        {
          /* The figures are not all wins, and they are not meant to be:
             together they are the tension the rest of the page is about. */
          type: "stats",
          items: [
            { value: "~4–5% → under 1%", label: "Disputed charges" },
            { value: "~70% → ~35%", label: "Trial-to-paid conversion" },
            { value: "33% → 52%", label: "Post-signup app opens" },
          ],
        },
      ],
    },

    {
      id: "problem",
      nav: "The problem",
      eyebrow: "The problem",
      heading: "A high-converting flow was setting the wrong expectations",
      blocks: [
        {
          type: "text",
          body: [
            "About 70% of trial users became paid members, but 50% of those users would cancel and dispute charges in the first 3 months.",
            "I ran two rapid validation sprints with UXR to understand where the confusion was coming from. The first focused on iterating on the landing page and signup experience. The second looked at the post-onboarding journey and the value we could bring to the user after they sign up.",
            "Three problems kept coming up.",
          ],
        },
        {
          type: "problems",
          items: [
            {
              title: "People were not always sure who the cashback was coming from.",
              body: "The cashback source was unclear. Some users thought the offer came from the partner they had just purchased from.",
              media: {
                label: "Offer — $20 cashback after a partner purchase",
                src: "/img/rebates/journey-ad.svg",
                /* The ad is 260×306, not a phone screen: cropped to the
                   frame it loses both margins and most of its copy. */
                fit: "contain",
              },
            },
            {
              title: "Some did not realize they were signing up for a recurring membership.",
              body: "The membership was easy to miss. Some users did not realize they had signed up for a recurring paid membership.",
              media: {
                label: "Payment — card details, with the membership terms below",
                src: "/img/rebates/journey-landing.svg",
              },
            },
            {
              title:
                "The journey felt disconnected — from the ad, to signup, to what happened after.",
              body: "The ad, landing page, onboarding, and post-signup experience did not always feel like one clear journey.",
              media: {
                label: "Post-signup — upload your receipt to claim the $20",
                src: "/img/rebates/journey-receipt.svg",
              },
            },
          ],
        },
      ],
    },

    {
      id: "approach",
      nav: "Approach",
      eyebrow: "The approach",
      heading: "Showing the right information at the right time",
      blocks: [
        {
          type: "text",
          body: [
            "After a number of iterations, the solution was not simply adding more information. I had to decide what people needed to understand before signing up, and what could wait until after.",
          ],
        },
        {
          type: "split",
          items: [
            {
              title: "Before signup",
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
        {
          type: "compare",
          label: "The reward journey",
          sides: [
            {
              name: "Before",
              title: "One sign-up, and the payoff at the end of it.",
              body: "See the ad after a purchase, take the $20 offer, sign up, upload a receipt, get the cashback. Everything a member might want to know about the membership sat in the one screen they passed through on the way to the money.",
              media: {
                label: "Before — a single run from the ad to the cashback",
                src: "/img/rebates/split-before.svg",
                fit: "contain",
              },
            },
            {
              name: "After",
              title: "Four steps, each one paying out.",
              body: "The same $20, broken into a journey: sign up, get the app, turn on location rewards, upload a receipt — $5, $5, $5 and $10. Each step says what it is worth, and all of it feeds the Rebates Hub, which holds the progress and the next thing to do.",
              media: {
                label: "After — four steps, each with its own reward, feeding the Hub",
                src: "/img/rebates/split-after.svg",
                fit: "contain",
              },
            },
          ],
        },
      ],
    },

    {
      id: "solution",
      nav: "Solution",
      eyebrow: "The solution",
      heading: "A clearer signup and a guided reward journey",
      blocks: [
        {
          type: "text",
          body: [
            "I made the membership and recurring price clearer before payment, then turned the reward into a four-step journey that showed members their progress and next action.",
            "The changes improved trust. Disputed charges dropped from about 4–5% to under 1%, and the guided post-signup experience increased app opens from about 33% to 52%.",
          ],
        },
        {
          type: "stats",
          items: [
            { value: "~4–5% → under 1%", label: "Disputed charges" },
            { value: "33% → 52%", label: "Post-signup app opens" },
          ],
        },
        {
          type: "compare",
          label: "Landing page",
          sides: [
            {
              name: "Before",
              media: {
                label: "Landing page, before — the offer, with the terms below the fold",
                ratio: 375 / 812,
              },
            },
            {
              name: "After",
              media: {
                label:
                  "Landing page, after — the membership, the price and the renewal at the decision point",
                ratio: 375 / 812,
              },
            },
          ],
        },
        {
          type: "compare",
          label: "Post-onboarding",
          sides: [
            {
              name: "Before",
              media: {
                label: "Post-onboarding, before — one claim screen",
                ratio: 375 / 812,
              },
            },
            {
              name: "After",
              media: {
                label: "Post-onboarding, after — progress, and the next action",
                ratio: 375 / 812,
              },
            },
          ],
        },
      ],
    },

    {
      id: "new-problem",
      nav: "New problem",
      eyebrow: "New problem",
      heading: "Clearer, and harder to convert",
      blocks: [
        {
          type: "text",
          body: [
            "Making the membership clearer came at the cost of a decrease in conversion rates, and we were aware of that going into it. Trial-to-paid conversion dropped from about 70% to 35%.",
            "Going back to the drawing board, we continued to iterate on how to balance the amount of transparency against the amount of information users want to see, and on how we could bring the conversion rate back up. I used what we had learned to keep the information that helped people make an informed decision, and to question the friction that did not.",
            "As Rebates continued to grow, I also carried the strongest part of the new experience — progress and a clear next action — into the Rebates Hub, where members could see what they had completed, what was available, and what to do next.",
          ],
        },
        { type: "lede", body: "New solution" },
        {
          type: "gallery",
          caption: "Rebates 1.5 — the same transparency, with less of it in the way.",
          items: [
            { label: "Rebates 1.5 — the offer", title: "Offer", ratio: 375 / 812 },
            { label: "Rebates 1.5 — signup", title: "Signup", ratio: 375 / 812 },
            { label: "Rebates 1.5 — the first step", title: "First step", ratio: 375 / 812 },
          ],
        },
        {
          type: "gallery",
          caption: "Rebates Hub — what is done, what is available, and what to do next.",
          items: [
            { label: "Hub — in progress", title: "In progress", ratio: 375 / 812 },
            { label: "Hub — a step complete", title: "Step complete", ratio: 375 / 812 },
            { label: "Hub — the reward claimed", title: "Claimed", ratio: 375 / 812 },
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
              title: "Clarity does not mean more information.",
              body: "People need the right information at the right time, especially when they are deciding whether to sign up.",
            },
            {
              title: "Good product decisions require looking at more than one metric.",
              body: "Reducing disputed charges improved trust, but it also hurt conversion, so I had to think about both the user experience and the business impact.",
            },
            {
              title: "Not every solution works everywhere.",
              body: "Some patterns worked well after signup but did not translate back into acquisition. Testing helped us understand what to keep, what to change, and what not to pursue.",
            },
          ],
        },
      ],
    },
  ],
};
