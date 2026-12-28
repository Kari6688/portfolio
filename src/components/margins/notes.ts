import type { Anchor, Mark, Note } from "./types";

/**
 * Karima's notes on her own case studies.
 *
 * DRAFTS. Each one restates something the studies already say (the source
 * is given beside it), so there are no new claims here, but the wording is
 * not hers yet. They show with ?margins until HER_NOTES_OPEN is on.
 */
const on = (quote: string): Anchor => ({ kind: "text", quote, before: "", after: "" });

const hers = (id: string, anchor: Anchor, mark: Mark, text: string): Note => ({
  id: `k-${id}`,
  by: "karima",
  anchor,
  mark,
  text,
});

export const herNotes: Record<string, Note[]> = {
  protection: [
    /* protection.ts, the trial signup figure */
    hers(
      "reassuring",
      on("The reassuring version performed best."),
      "underline",
      "27.8% more trial signups than the control.",
    ),
    /* the first research quote: "it's only $500… I would probably cancel" */
    hers(
      "bait",
      on("bait and switch"),
      "circle",
      "“100% reimbursement” meant up to $500. One person said they’d probably cancel over that.",
    ),
    /* the approach section: one proof block under every headline */
    hers(
      "one-thing",
      on("the comparison is the promise and nothing else"),
      "underline",
      "Same three rows under every headline, so we’d know what won.",
    ),
    hers(
      "winner",
      { kind: "image", src: "/img/protection/position-worryfree.svg", x: 0.5, y: 0.2 },
      "circle",
      "This one!",
    ),
    /* the lede above it: "simplify without breaking anything" */
    hers(
      "harm",
      on("“do no harm” test"),
      "circle",
      "A flat result was the good result.",
    ),
  ],
  claims: [
    /* the before/after caption: ten steps */
    hers(
      "asks",
      on("it asks only what this claim needs"),
      "underline",
      "Ten steps, one question on each.",
    ),
    /* the overview: replaced the third-party form */
    hers(
      "annoyed",
      on("when the member is already annoyed"),
      "underline",
      "So the form can’t be the second thing that goes wrong.",
    ),
  ],
  rebates: [
    /* learnings: "Clarity does not mean more information." */
    hers(
      "wait",
      on("what could wait until after"),
      "circle",
      "Clearer didn’t mean more words. It meant the right ones, sooner.",
    ),
    /* the solution figures */
    hers(
      "cost",
      on("dropped from about 70% to 35%"),
      "underline",
      "The cost of being clear. Disputes went from about 5% to under 1%.",
    ),
  ],
};
