import type { CaseStudy } from "./types";

/**
 * Copy is transcribed from the "Rebates — Website Version" Notion page.
 * Section grouping follows the six-item rail in the Figma case study layout:
 * Overview / The Problem / Approach / Solution / Visuals / Learnings.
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
      heading: "0→1 growth product, built quickly in ambiguity",
      blocks: [
        {
          type: "text",
          body: [
            "I worked on the acquisition team at Super.com, where we partnered with post-checkout networks to introduce people to Super+ through offers like cashback.",
            "These users had just finished a purchase somewhere else, so the challenge was getting them into Super.com in a way that felt clear and trustworthy.",
            "The original flow converted well, but many users were confused about what they had signed up for. Some cancelled quickly or disputed the charge.",
            "Our goal was to bring in **higher-quality users** by making the membership clearer without adding unnecessary friction.",
          ],
        },
        {
          type: "callout",
          icon: "✦",
          title: "The story in one line",
          body: "A high-converting acquisition funnel was creating the wrong customer expectations. Making it more transparent fixed disputes but nearly halved conversion. The work then became figuring out how to preserve informed intent while removing unnecessary friction.",
        },
        {
          type: "lede",
          body: "The redesign improved trust — and exposed the next problem.",
        },
        {
          type: "stats",
          items: [
            { value: "4% → under 1%", label: "Membership cancelations" },
            { value: "33% → 52%", label: "Post-signup app downloads" },
          ],
        },
        {
          type: "text",
          body: [
            "The numbers are intentionally not all wins. They tell the core tension of the project: we improved trust and transaction quality, but at a real cost to conversion. The rest of the work was about rebuilding performance without undoing the transparency gains.",
          ],
        },
        {
          type: "image",
          label: "Final designs — acquisition, guided reward journey, Hub",
          caption: "Final designs — acquisition, guided reward journey, Hub",
          ratio: 864 / 483,
        },
      ],
    },

    {
      id: "problem",
      nav: "The Problem",
      eyebrow: "The problem",
      heading: "A high-converting funnel was creating the wrong expectations",
      blocks: [
        {
          type: "text",
          body: [
            "A customer could finish a purchase in another app, see an offer for cashback, and enter a short trial that became a paid monthly membership.",
            "The original flow converted extremely well: roughly 70% of trial users became paid members.",
            "But downstream behavior showed that the journey was not creating enough informed intent.",
            "Customer complaints and chargebacks surfaced three connected problems:",
          ],
        },
        {
          /*
            The original screens in the order a customer met them, each
            carrying the problem it caused. focus is the region the point
            is about, measured as a percentage of the screen, so hovering
            a point spotlights the evidence for it.
          */
          type: "journey",
          caption: "The original journey — offer, payment, post-signup",
          // Artwork goes in /public/img/rebates/ as journey-offer.png,
          // journey-payment.png and journey-postsignup.png; add `src` to each
          // step and the placeholders give way to the real screens.
          steps: [
            {
              label: "Offer — $20 cashback after a partner purchase",
              focus: { x: 24, y: 4, w: 52, h: 7 },
              title: "Some users thought the cashback came from the partner they had just purchased from.",
              body: "They did not immediately realize they were entering a separate Super.com experience.",
            },
            {
              label: "Payment — card details, with the membership terms below",
              focus: { x: 3, y: 80, w: 94, h: 10 },
              title: "Some customers did not realize they had signed up for a recurring membership at all.",
              body: "This showed up directly in customer complaints. The trial, the price and the renewal sat in a legal block under the fold.",
            },
            {
              label: "Post-signup — upload your receipt to claim the $20",
              focus: { x: 4, y: 52, w: 92, h: 30 },
              title: "The ad, landing experience, and post-signup journey did not tell one coherent story.",
              body: "Users could enter through one promise, encounter a different company and membership relationship, then land somewhere that did not always make the next action obvious.",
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
          type: "quote",
          body: "The challenge was making the membership clear enough to build trust, without adding so much information that the cashback experience became harder to understand.",
        },
        {
          type: "lede",
          body: "Clarity before signup, guidance after it.",
        },
        {
          type: "list",
          items: [
            { title: "Before payment", body: "Who the offer was from, that this was a membership, what it cost, and that the charge recurred." },
            { title: "After signup", body: "What did I just unlock? What do I do next? How far along am I? How do I complete the reward?" },
          ],
        },
        {
          type: "text",
          body: [
            "The redesign resulted in one connected member journey. The experience gives members a different kind of clarity at each stage: enough context to make an informed decision before signup, then enough guidance to understand what to do next after it.",
          ],
        },
        {
          type: "steps",
          items: [
            "Sees $20 cashback",
            "Understands membership",
            "Signs up",
            "Sees reward progress",
            "Opens app",
            "Completes reward",
            "Returns to Hub",
          ],
        },
        {
          type: "image",
          label: "End-to-end member journey visual",
          caption: "End-to-end member journey",
          ratio: 864 / 483,
        },
        {
          type: "lede",
          body: "Make the recurring commitment impossible to miss.",
        },
        {
          type: "text",
          body: [
            "The original experience benefited from feeling native to the partner checkout, but that same continuity made the transition into Super.com easier to overlook.",
            "My first judgment was to prioritize informed customer intent over maximum conversion. I made the information that materially changed the decision — who the offer was from, what the membership was, what it cost, and that it recurred — visually harder to miss before payment.",
            "The goal was not maximum disclosure. It was clearer prioritization at the decision point.",
          ],
        },
        {
          type: "image",
          label: "Before / after hierarchy",
          caption: "Before / after — hierarchy at the decision point",
          ratio: 864 / 483,
        },
        {
          type: "stats",
          items: [
            { value: "~4–5% → under 1%", label: "Payment disputes" },
            { value: "~70% → ~35%", label: "Trial-to-paid" },
            { value: "~$42 → ~$91", label: "Cost per subscriber" },
          ],
        },
        {
          type: "quote",
          body: "The redesign solved the trust problem — but nearly doubled the cost of acquiring a subscriber.",
        },
        {
          type: "text",
          body: [
            "The question changed from “how do we make the membership clearer?” to: how do we preserve informed customer intent while removing friction that does not help someone make a better decision?",
          ],
        },
        {
          type: "lede",
          body: "The research told me what had to stay — and what could move later.",
        },
        {
          type: "text",
          body: [
            "I used two rapid validation sprints alongside live product experiments: one focused on acquisition and onboarding, and one focused on the post-signup journey.",
            "Because this was a fast-moving 0→1 build, I did not treat research as a separate phase. I sat in on moderated sessions with recruited participants entering through a realistic post-purchase flow and iterated between sessions. The loop became: observe → make a judgment → change the design → validate again.",
          ],
        },
        {
          type: "findings",
          items: [
            {
              finding: "Users needed clearer continuity across the journey",
              body: "The confusion between the partner experience and Super.com reinforced that the source of the reward and the membership relationship needed to become clear earlier.",
              decision: "I strengthened Super.com and membership context at the decision point.",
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
      eyebrow: "One end-to-end example",
      heading: "From signup to a clear next action",
      blocks: [
        {
          type: "text",
          body: [
            "Once someone had made an informed decision to join, the problem changed from explaining the membership to helping them experience its value.",
            "I restructured the reward from one large claim into a four-step journey with visible progress and explicit next actions.",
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
            "The second validation sprint focused on whether this made sense without internal product context. The guided interaction tested well qualitatively, so we shipped the model and measured whether more members continued the journey.",
          ],
        },
        {
          type: "stats",
          items: [
            { value: "33% → 52%", label: "Post-signup app-open rate" },
            { value: "+19 pts", label: "Absolute increase" },
            { value: "~58%", label: "Relative lift" },
          ],
        },
        {
          type: "text",
          body: [
            "Because the reward journey continued in the app, app opens gave us a behavioral signal that more new members were reaching and continuing into the next part of the experience.",
          ],
        },
      ],
    },

    {
      id: "visuals",
      nav: "Visuals",
      eyebrow: "As the product grew",
      heading: "The same model became a reusable rewards surface",
      blocks: [
        {
          type: "text",
          body: [
            "The Hub is not the main story of this project, but it shows how the model scaled.",
            "As Rebates added more ways to earn, the guided journey needed somewhere to persist. I later evolved the same progress + next action model into a shared Rebates Hub, where members could see what they had completed, what was available, and what to do next.",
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
        {
          type: "quote",
          body: "What began as an activation pattern became a reusable product surface as the rewards ecosystem grew.",
        },
      ],
    },

    {
      id: "learnings",
      nav: "Learnings",
      eyebrow: "What I learned",
      heading: "Clarity is an information-prioritization problem",
      blocks: [
        {
          type: "quote",
          body: "Clarity isn't about showing users everything. It's about showing them the right information at the moment they need it.",
        },
        {
          type: "text",
          body: [
            "I started this work thinking about transparency largely as an information problem: if people were confused, we needed to explain more.",
            "I left it understanding that transparency is really an information-prioritization problem. The membership commitment needs to be unmistakable before someone pays. Secondary education does not need the same weight at the same moment.",
            "This project also taught me to design beyond the screen in front of me. Improving one metric could easily make another worse, so the real work was understanding the product and business as a system and deciding which tradeoff created the healthiest outcome overall.",
            "Because this was a fast-paced 0→1 build, I also learned that moving quickly does not have to mean skipping research. The strongest decisions came from making validation part of delivery.",
          ],
        },
        {
          type: "quote",
          body: "Keep the clarity that builds trust. Cut the friction — not the disclosure.",
        },
      ],
    },
  ],
};
