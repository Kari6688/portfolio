import type { CaseStudy } from "./types";

/** Transcribed from the "Protection — Website Version" Notion page. */
export const protection: CaseStudy = {
  slug: "protection",
  client: "Super.com",
  title: "Building a protection product from 0→1 to scale",
  /* The standfirst used to carry this under the title. It says more as
     a paragraph with the client named above it, which is how the other
     studies open. */
  intro: {
    heading: "Super.com, all in one savings app",
    body: [
      "Super.com is a membership app that helps people save on everyday spending. Shipment Protection was a new benefit inside that membership, with no established mental model for members to fall back on — so the work ran from launching the benefit, through building the claims experience, and into a system that could hold more than one protection product.",
    ],
  },

  meta: [
    { label: "Role", lines: ["Product Designer"] },
    { label: "Timeline", lines: ["2025–2026"] },
    { label: "Scope", lines: ["0→1 product design", "Claims, experimentation"] },
    { label: "Tools", lines: ["Figma", "Maze"] },
  ],

  hero: { label: "Hero — protection system" },

  sections: [
    {
      id: "overview",
      nav: "Overview",
      eyebrow: "Overview",
      heading: "A new benefit, an in-house claims flow, and a system to hold them",
      blocks: [
        {
          type: "callout",
          icon: "✦",
          title: "The story in one line",
          body: "I helped build Super.com's shipment-protection experience from the ground up. I tested how to position the benefit, designed the in-house claims flow and its eligibility logic, and later designed the plan-aware experience that brought multiple protection benefits into one coherent system. The strongest acquisition experiment drove a +27.8% relative lift in trial signup vs. control.",
        },
        {
          type: "facts",
          items: [
            { term: "Role", detail: "Product Designer" },
            { term: "Timeline", detail: "2025–2026" },
            {
              term: "Scope",
              detail:
                "0→1 product design, claims, experimentation, information architecture, product scaling",
            },
          ],
        },
        { type: "lede", body: "At a glance." },
        {
          type: "stats",
          items: [
            { value: "+27.8%", label: "Relative lift in trial signup vs. control" },
            { value: "0→1", label: "In-house claims experience" },
            { value: "~235K / group", label: "Protection Hub validation" },
            { value: "100%", label: "US membership rollout" },
          ],
        },
      ],
    },

    {
      id: "proving",
      nav: "Proving",
      eyebrow: "01 — Proving the promise",
      heading: "Peace of mind made the product easier to value",
      blocks: [
        {
          type: "text",
          body: [
            "How do we make a brand-new protection benefit understandable and desirable?",
            "Shipment Protection was a new product with no established mental model for members. Before refining the operational experience, we first needed to understand what made the benefit feel valuable.",
            "I tested multiple positioning directions, including more functional reimbursement language and a more emotional “worry-free protection” framing.",
          ],
        },
        {
          type: "stats",
          items: [
            { value: "4.59% → 5.87%", label: "Trial signup" },
            { value: "+27.8%", label: "Relative lift vs. control" },
            {
              value: "Significant",
              label: "With correction for multiple comparisons",
            },
          ],
        },
        {
          type: "quote",
          body: "People responded more strongly to the outcome of protection — peace of mind — than to the mechanics of reimbursement.",
        },
        {
          type: "text",
          body: [
            "The important learning was not just the growth result. It changed how I thought about the product: lead with the confidence protection provides, then explain the mechanics needed to support that promise.",
          ],
        },
        {
          type: "image",
          label: "Positioning variants + winning result",
          caption: "Positioning variants and the winning result",
        },
      ],
    },

    {
      id: "delivering",
      nav: "Delivering",
      eyebrow: "02 — Delivering the promise",
      heading: "The real product started when something went wrong",
      blocks: [
        {
          type: "text",
          body: [
            "Getting someone to choose protection was only the first half of the experience. The harder problem was making that promise work when a member actually needed help.",
            "The existing claims process relied on a third-party form. I designed an in-house multi-step claims experience so we could control the product logic instead of forcing members through a generic form.",
          ],
        },
        { type: "image", label: "In-house claim flow", caption: "The in-house claim flow" },
        {
          type: "lede",
          body: "Policy complexity should live in the system, not in the member's head.",
        },
        {
          type: "text",
          body: [
            "The hard part was not deciding what fields belonged in the form. It was deciding what the product should ask, explain, or prevent next based on the member's situation.",
            "I mapped the eligibility logic — membership status, payout limits, filing windows, claim type, and evidence requirements — and translated it into conditional steps and validation messaging.",
          ],
        },
        {
          type: "rules",
          head: ["Policy / business rule", "Product logic", "What the member experiences"],
          rows: [
            [
              "Different claim types have different filing windows",
              "Timing validation changes based on issue type",
              "Deadline guidance appears only when relevant",
            ],
            [
              "Damage requires different evidence than loss",
              "Claim type changes required uploads",
              "Only relevant proof is requested",
            ],
            [
              "Ineligible cases should not reach the end of the form",
              "Eligibility is checked before later steps",
              "Members get a clear explanation earlier instead of a late rejection",
            ],
          ],
        },
        {
          type: "text",
          body: [
            "The judgment was to keep the policy complexity behind the interface and make the experience adapt to the claim, rather than ask members to interpret the rules themselves.",
          ],
        },
        {
          type: "image",
          label: "Lost / stolen vs. damaged claim branch",
          caption: "Lost / stolen versus damaged claim branches",
        },
      ],
    },

    {
      id: "scaling",
      nav: "Scaling",
      eyebrow: "03 — Scaling the promise",
      heading: "The benefits could share one mental model without sharing identical rules",
      blocks: [
        {
          type: "text",
          body: [
            "As more protection benefits were added, the challenge was no longer designing each one well in isolation. The experience needed to support different products, plans, eligibility states, and claim logic without making each benefit feel like a separate system.",
            "The product direction moved toward consolidation. My design challenge was making that strategy work across different member states and products.",
          ],
        },
        {
          type: "list",
          items: [
            {
              title: "Before",
              body: "Separate benefit → separate entry point → separate rules → separate claims path",
            },
            {
              title: "After",
              body: "Protection → plan-aware benefits → shared interaction model → product-specific logic behind the scenes",
            },
          ],
        },
        {
          type: "image",
          label: "Before / after protection architecture",
          caption: "Before and after the protection architecture",
        },
        {
          type: "text",
          body: [
            "I designed the plan-aware gating and hierarchy so the same destination could work for someone with Shipment Protection only and someone with access to a broader set of benefits.",
          ],
        },
        {
          type: "quote",
          body: "Standardize the mental model and interaction patterns; preserve flexibility in the underlying product rules.",
        },
        {
          type: "images",
          items: [
            { label: "Consolidated homepage tile", ratio: 4 / 3 },
            { label: "Protection Hub", ratio: 4 / 3 },
          ],
          caption: "The consolidated tile and the Protection Hub",
        },
        {
          type: "lede",
          body: "Success meant simplifying without breaking what already worked.",
        },
        {
          type: "text",
          body: [
            "Unlike the acquisition experiments, the Hub was not designed to create lift. The goal was to simplify the product without harming core behavior. At roughly 235K users per group:",
          ],
        },
        {
          type: "list",
          items: [
            { title: "Cancellations stayed essentially flat" },
            { title: "Payment disputes trended down" },
            { title: "Claim-entry engagement remained healthy" },
            { title: "FAQ visits fell significantly" },
          ],
        },
        {
          type: "text",
          body: [
            "The FAQ movement was not something I treated as an automatic win. Lower usage could mean improved clarity, but it could also mean reduced discoverability, so we interpreted it alongside the other guardrails rather than in isolation.",
            "The Hub ultimately shipped to 100% of US membership traffic.",
          ],
        },
      ],
    },

    {
      id: "impact",
      nav: "Impact",
      eyebrow: "Impact",
      heading: "From a new benefit to a live protection system",
      blocks: [
        {
          type: "rules",
          head: ["Outcome", "What it proved"],
          rows: [
            [
              "+27.8% relative lift in trial signup vs. control",
              "The emotional value of protection resonated more strongly than purely functional reimbursement framing.",
            ],
            [
              "0→1 in-house claims experience",
              "Policy and eligibility rules became conditional product behavior instead of user interpretation.",
            ],
            [
              "~235K users per group",
              "The consolidated architecture was tested at large scale.",
            ],
            ["100% US membership rollout", "The shared Protection system became the live destination."],
          ],
        },
      ],
    },

    {
      id: "learnings",
      nav: "Learnings",
      eyebrow: "What I learned",
      heading: "Selling the promise was only the beginning",
      blocks: [
        {
          type: "quote",
          body: "A protection product is both the promise you sell and the experience that has to deliver on that promise when something goes wrong.",
        },
        {
          type: "text",
          body: [
            "I started by asking how to make a new benefit understandable and desirable. As the product matured, my work shifted toward translating policy into product behavior and designing a system that could support multiple benefits without exposing that complexity to members.",
          ],
        },
      ],
    },
  ],
};
