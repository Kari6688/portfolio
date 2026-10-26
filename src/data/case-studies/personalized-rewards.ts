import type { CaseStudy } from "./types";

/** Transcribed from the "Personalized Rewards — Website Version" Notion page. */
export const personalizedRewards: CaseStudy = {
  slug: "personalized-rewards",
  client: "Super.com",
  title: "Giving members control over their monthly reward",
  intro: {
    heading: "Super.com, all in one savings app",
    body: [
      "Super.com is a membership app that helps people save on everyday spending. Members received the same monthly reward category whether or not it matched what they cared about — so the work was turning a fixed, one-size-fits-all benefit into a rewards experience people choose for themselves.",
    ],
  },

  meta: [
    { label: "Role", lines: ["Product Designer"] },
    { label: "Timeline", lines: ["2026"] },
    { label: "Scope", lines: ["End-to-end design", "Personalization"] },
    { label: "Tools", lines: ["Figma", "Maze"] },
  ],

  hero: { label: "Hero — personalized reward selection" },

  sections: [
    {
      id: "overview",
      nav: "Overview",
      eyebrow: "Overview",
      heading: "A fixed benefit became something members choose",
      blocks: [
        {
          type: "callout",
          icon: "✦",
          title: "The story in one line",
          body: "Members previously received the same monthly reward category whether or not it matched what they cared about. I designed a new experience that lets people choose their own reward, with an optional recommendation to make the decision easier. The system was designed once and reused across three product surfaces.",
        },
        {
          type: "facts",
          items: [
            { term: "Role", detail: "Product Designer" },
            { term: "Timeline", detail: "2026" },
            {
              term: "Scope",
              detail:
                "End-to-end product design, personalization, experimentation, cross-surface experience",
            },
          ],
        },
      ],
    },

    {
      id: "problem",
      nav: "The Problem",
      eyebrow: "The problem",
      heading: "Everyone was getting the same reward",
      blocks: [
        {
          type: "text",
          body: [
            "Members previously received one fixed monthly reward category.",
            "That was simple, but it assumed the same benefit would feel useful to everyone.",
            "I redesigned the experience around a more flexible idea:",
          ],
        },
        {
          type: "quote",
          body: "Give people a relevant starting point, but let them choose what actually matters to them.",
        },
      ],
    },

    {
      id: "solution",
      nav: "Solution",
      eyebrow: "Final solution",
      heading: "A recommendation you are free to ignore",
      blocks: [
        { type: "lede", body: "A personalized recommendation." },
        {
          type: "image",
          label: "Recommended reward category",
          caption:
            "The experience can suggest a category based on recent shopping intent, but the recommendation is never forced.",
        },
        { type: "lede", body: "Category selection." },
        {
          type: "image",
          label: "Reward options",
          caption:
            "Members can browse the available categories and choose the one they want for the month.",
        },
        { type: "lede", body: "Confirmation and next step." },
        {
          type: "image",
          label: "Selected reward + redemption flow",
          caption: "A clear summary shows what they chose and what to do next.",
        },
      ],
    },

    {
      id: "approach",
      nav: "Approach",
      eyebrow: "Approach",
      heading: "Choice came before personalization",
      blocks: [
        {
          type: "text",
          body: [
            "The biggest product change was not the recommendation algorithm. It was giving members agency over a benefit that had previously been fixed for everyone.",
            "The recommendation exists to reduce effort, not to take away control.",
          ],
        },
        { type: "lede", body: "Recommend, but let the member override it." },
        {
          type: "text",
          body: ["The design needed to work for two kinds of people:"],
        },
        {
          type: "list",
          items: [
            {
              title: "Someone who sees a relevant suggestion",
              body: "and wants the fastest path forward",
            },
            {
              title: "Someone who wants something different",
              body: "and expects full control",
            },
          ],
        },
        {
          type: "text",
          body: [
            "The solution was to make the recommendation prominent but always editable.",
          ],
        },
        { type: "lede", body: "More choice is useful — until it becomes work." },
        {
          type: "text",
          body: [
            "We tested two different amounts of choice — 7 visible categories and 3 rotating categories — and two reward values, creating four experiment variants in total.",
            "The question was not simply “does personalization work?” It was:",
          ],
        },
        {
          type: "quote",
          body: "How much choice feels empowering before the decision becomes harder than the benefit itself?",
        },
      ],
    },

    {
      id: "surfaces",
      nav: "Surfaces",
      eyebrow: "One experience",
      heading: "The same mechanic across three product surfaces",
      blocks: [
        {
          type: "text",
          body: [
            "The same monthly reward mechanic needed to work in three different parts of the product.",
            "I designed one reusable core flow and adapted the surrounding entry points instead of creating three independent experiences.",
          ],
        },
        {
          type: "images",
          items: [
            { label: "Surface one", ratio: 3 / 4 },
            { label: "Surface two", ratio: 3 / 4 },
            { label: "Surface three", ratio: 3 / 4 },
          ],
          caption: "One core flow, three entry points",
        },
      ],
    },

    {
      id: "results",
      nav: "Results",
      eyebrow: "Results",
      heading: "The business result is still inconclusive",
      blocks: [
        {
          type: "text",
          body: [
            "No experiment variant has produced a statistically significant lift on the primary business metric so far.",
            "That does not erase the user-facing product change: members now have control over something that used to be decided for them.",
            "I separate those two outcomes intentionally — product value is more choice and control for the member; business validation is still being measured.",
          ],
        },
        {
          type: "stats",
          items: [
            { value: "7", label: "Reward categories" },
            { value: "4", label: "Experiment variants" },
            { value: "3", label: "Product surfaces using one core experience" },
          ],
        },
      ],
    },

    {
      id: "learnings",
      nav: "Learnings",
      eyebrow: "Reflection",
      heading: "Personalization is not automatically valuable",
      blocks: [
        {
          type: "text",
          body: [
            "This project reinforced that personalization is not automatically valuable just because it is personalized.",
            "The strongest part of the experience is the control it gives the member. The design challenge is making that choice feel useful without making it feel like work.",
          ],
        },
      ],
    },
  ],
};
