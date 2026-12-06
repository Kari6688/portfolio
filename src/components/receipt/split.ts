/**
 * The arithmetic behind splitting a receipt, in whole cents.
 *
 * Every amount is split with the largest-remainder method, so the
 * pieces always add back up to the thing they were cut from: three
 * people sharing $10.00 pay 3.34, 3.33 and 3.33, never 3.33 three
 * times with a cent nobody owns. That holds all the way down, so the
 * totals on the seats plus what is still unclaimed is the bill, to
 * the cent, and anyone checking it with a calculator gets the same.
 */

export type Person = { id: string; name: string };

export type Dish = {
  id: string;
  name: string;
  /** In cents. */
  price: number;
  /** Who ate it. One means it is theirs; any more and it is shared. */
  eaters: string[];
  /** Put in the middle of the table, whoever it ends up split between. */
  shared: boolean;
};

export type Bill = {
  dishes: Dish[];
  people: Person[];
  /** Percentages, e.g. 14.975 and 15. */
  tax: number;
  tip: number;
};

export type Line = { dish: Dish; cents: number; of: number };

export type Share = {
  person: Person;
  lines: Line[];
  food: number;
  tax: number;
  tip: number;
  total: number;
};

export type Split = {
  subtotal: number;
  tax: number;
  tip: number;
  total: number;
  shares: Share[];
  /** Dishes nobody has claimed yet, and what they come to with tax and tip. */
  unclaimed: { dishes: Dish[]; food: number; tax: number; tip: number; total: number };
};

/** Cut `total` into integers in proportion to `weights`, summing exactly. */
export function allocate(total: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (sum <= 0 || total === 0) return weights.map(() => 0);
  const exact = weights.map((w) => (total * w) / sum);
  const out = exact.map(Math.floor);
  let left = total - out.reduce((a, b) => a + b, 0);
  /* Ties go to whoever comes first, so the same bill splits the same way. */
  const order = exact.map((e, i) => [e - Math.floor(e), i] as const).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (let k = 0; left > 0; k = (k + 1) % order.length, left--) out[order[k][1]]++;
  return out;
}

export function split(bill: Bill): Split {
  const ids = bill.people.map((p) => p.id);
  const live = (d: Dish) => d.eaters.filter((e) => ids.includes(e));

  const lines = new Map<string, Line[]>(ids.map((id) => [id, []]));
  const unclaimedDishes: Dish[] = [];
  let unclaimedFood = 0;

  for (const d of bill.dishes) {
    const eaters = live(d);
    if (eaters.length === 0) {
      unclaimedDishes.push(d);
      unclaimedFood += d.price;
      continue;
    }
    const cuts = allocate(d.price, eaters.map(() => 1));
    eaters.forEach((e, i) => lines.get(e)!.push({ dish: d, cents: cuts[i], of: eaters.length }));
  }

  const subtotal = bill.dishes.reduce((a, d) => a + d.price, 0);
  const tax = Math.round((subtotal * bill.tax) / 100);
  /* Tip on the food, before tax, the way it is usually worked out. */
  const tip = Math.round((subtotal * bill.tip) / 100);

  const food = ids.map((id) => lines.get(id)!.reduce((a, l) => a + l.cents, 0));
  /* The unclaimed pile takes its cut too, last, so nobody is quietly
     charged tax on a dish that is not theirs yet. */
  const weights = [...food, unclaimedFood];
  const taxes = allocate(tax, weights);
  const tips = allocate(tip, weights);

  const shares = bill.people.map((person, i) => ({
    person,
    lines: lines.get(person.id)!,
    food: food[i],
    tax: taxes[i],
    tip: tips[i],
    total: food[i] + taxes[i] + tips[i],
  }));
  const n = ids.length;
  return {
    subtotal,
    tax,
    tip,
    total: subtotal + tax + tip,
    shares,
    unclaimed: {
      dishes: unclaimedDishes,
      food: unclaimedFood,
      tax: taxes[n],
      tip: tips[n],
      total: unclaimedFood + taxes[n] + tips[n],
    },
  };
}

export const money = (cents: number) => (cents / 100).toFixed(2);

/** "2.5" → 250, "$12" → 1200, nonsense → null. */
export function cents(text: string): number | null {
  const t = text.replace(/[^0-9.,]/g, "").replace(",", ".");
  if (!t) return null;
  const v = Number(t);
  return Number.isFinite(v) ? Math.round(v * 100) : null;
}

const fraction = (n: number) => (n === 2 ? "½" : n === 3 ? "⅓" : n === 4 ? "¼" : `1/${n}`);
export const shareOf = (l: Line) => (l.of > 1 ? `${fraction(l.of)} of ${money(l.dish.price)}` : "");

/** The plain-text breakdown for a group chat. */
export function summary(bill: Bill, s: Split): string {
  const out: string[] = [];
  out.push(`Split — $${money(s.total)} (food ${money(s.subtotal)} + tax ${bill.tax}% + tip ${bill.tip}%)`, "");
  for (const sh of s.shares) {
    out.push(`${sh.person.name || "Someone"}: $${money(sh.total)}`);
    for (const l of sh.lines) {
      out.push(`  ${l.dish.name || "Dish"}${l.of > 1 ? ` (${fraction(l.of)})` : ""}  ${money(l.cents)}`);
    }
    if (sh.lines.length) out.push(`  tax ${money(sh.tax)} · tip ${money(sh.tip)}`);
    out.push("");
  }
  if (s.unclaimed.dishes.length) {
    out.push(`Not claimed yet: $${money(s.unclaimed.total)}`);
    for (const d of s.unclaimed.dishes) out.push(`  ${d.name || "Dish"}  ${money(d.price)}`);
    out.push("");
  }
  return out.join("\n").trimEnd();
}
