import type { CaseStudy } from "./types";

/**
 * The claims case study, which the protection study has been promising.
 *
 * A scaffold, not a finished piece. Everything stated here is taken from
 * the protection Notion page, which is the only written source for this
 * work so far: the third-party form it replaced, the eligibility logic
 * it had to carry, the launch, and the halving of the claims the support
 * team had to look at. The artwork slots are empty on purpose — they
 * render as labelled grey boxes until the screens land, which is the
 * site's own way of saying a picture is still owed.
 *
 * What is missing is the middle: the research, the rules the flow
 * encodes, the decisions taken along the way. None of that is written
 * down anywhere I can read, so none of it is invented here.
 */
export const claims: CaseStudy = {
  slug: "claims",
  client: "Super.com",
  title: "Claims — Turning complex logic into a simple claims experience",
  intro: {
    heading: "Super.com, all in one savings app",
    body: [
      "Shipment Protection pays members back when a package is lost, stolen or damaged. This is the part of it that runs when something has actually gone wrong — the form a member fills in, and the eligibility rules behind it.",
    ],
  },

  meta: [
    { label: "Role", lines: ["Product Designer"] },
    { label: "Timeline", lines: ["2025–2026"] },
    { label: "Team", lines: ["1 PM", "3 Engineers", "1 Ops lead"] },
    { label: "Scope", lines: ["Claims", "Eligibility logic"] },
    {
      label: "Skills",
      lines: ["Product design", "Flow & logic design", "Content design"],
    },
  ],

  hero: { label: "Hero — the in-app claim flow" },

  sections: [
    {
      id: "overview",
      nav: "Overview",
      eyebrow: "Overview",
      heading: "What happens when the package does not arrive",
      blocks: [
        {
          type: "text",
          body: [
            "Signing up for protection is a promise. A claim is the moment the promise is tested — and it arrives when the member is already annoyed, because something they paid for has gone missing.",
            "I designed the in-app claims experience that replaced the third-party form Shipment Protection launched on, translating the policy's rules into a flow that adapts to the member's situation rather than asking them to work out which parts apply.",
          ],
        },
        {
          type: "stats",
          items: [
            { value: "~50%", label: "Fewer claims needing support review" },
            { value: "Oct 2025", label: "In-app claims launch" },
          ],
        },
      ],
    },

    {
      id: "problem",
      nav: "The problem",
      eyebrow: "The problem",
      heading: "A third-party form, hard at both ends",
      blocks: [
        {
          type: "text",
          body: [
            "The original claims process ran on a form owned by someone else. It was difficult for members to complete and difficult for our operations team to work through — a claim that arrived incomplete came back as a support conversation rather than as a decision.",
          ],
        },
      ],
    },

    {
      id: "solution",
      nav: "Solution",
      eyebrow: "The solution",
      heading: "A flow that knows which rules apply",
      blocks: [
        {
          type: "text",
          body: [
            "The policy has conditions — what counts as lost, how long after delivery a claim can be filed, what evidence a given case needs. In a static form all of them are the member's problem to read. In a flow they are the flow's problem: it asks only what this claim needs, and it asks in an order that makes sense from where the member is standing.",
            "Fewer incomplete claims arriving meant roughly half as many reaching the support team for review.",
          ],
        },
        {
          type: "beforeAfter",
          label: "The claim, before and after",
          before: {
            name: "Third-party form",
            media: { label: "The third-party claim form members started on" },
          },
          after: {
            name: "In-app claim flow",
            media: {
              label: "The in-app claim flow, from the first step to the confirmation",
            },
            clip: {
              src: "/video/sp-claim.mp4",
              webm: "/video/sp-claim.webm",
              still: "/img/protection/sp-claim-still.jpg",
            },
          },
          caption:
            "Ten steps that ask only what this claim needs, and a confirmation that says what happens next.",
        },
      ],
    },
  ],
};
